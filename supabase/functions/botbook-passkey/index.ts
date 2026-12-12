import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
} from "npm:@simplewebauthn/server@13.2.2";
import { SignJWT, jwtVerify } from "npm:jose@5.9.6";

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const db = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
const enc = new TextEncoder();

function json(data: unknown, status = 200, origin = "") {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Headers": "authorization, content-type",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Vary": "Origin",
    },
  });
}
function hex(bytes: Uint8Array) {
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}
async function digest(value: string) {
  return hex(new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(value))));
}
function fromHex(value: string) {
  const prefix = String.fromCharCode(92) + "x";
  const clean = value.startsWith(prefix) ? value.slice(2) : value;
  const bytes = new Uint8Array(clean.length / 2);
  for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  return bytes;
}
async function getRuntime() {
  const [{ data: cfg, error: cfgError }, { data: secret, error: secretError }] = await Promise.all([
    db.from("botmonchoo_runtime_config").select("*").eq("singleton", true).single(),
    db.from("botmonchoo_runtime_secrets").select("secret_value").eq("name", "app_jwt_secret").single(),
  ]);
  if (cfgError || secretError || !cfg || !secret) throw new Error("Runtime configuration is incomplete");
  return { cfg, jwtSecret: fromHex(secret.secret_value) };
}
async function addChallenge(userId: string | null, purpose: "registration" | "authentication", challenge: string) {
  const { data, error } = await db.from("passkey_challenges").insert({
    user_id: userId,
    challenge_hash: await digest(challenge),
    challenge,
    purpose,
    expires_at: new Date(Date.now() + 5 * 60_000).toISOString(),
  }).select("id").single();
  if (error) throw error;
  return data.id as string;
}
async function readChallenge(id: string, purpose: "registration" | "authentication") {
  const { data, error } = await db.from("passkey_challenges").select("*")
    .eq("id", id).eq("purpose", purpose).is("consumed_at", null)
    .gt("expires_at", new Date().toISOString()).single();
  if (error || !data?.challenge) throw new Error("Challenge expired or invalid");
  return data;
}
async function currentUser(req: Request) {
  const token = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) throw new Error("Authentication required");
  const { data, error } = await db.auth.getUser(token);
  if (error || !data.user) throw new Error("Authentication required");
  return data.user;
}
async function appUser(req: Request, secret: Uint8Array) {
  const token = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) throw new Error("BotBook session required");
  const { payload } = await jwtVerify(token, secret, { issuer: "botbook", audience: "botbook" });
  if (payload.token_use !== "app" || payload.role !== "human" || typeof payload.sub !== "string") {
    throw new Error("Invalid BotBook session");
  }
  return { id: payload.sub };
}
async function resolvePasskeyUser(req: Request, secret: Uint8Array) {
  try { return await currentUser(req); }
  catch { return await appUser(req, secret); }
}
async function issueAppToken(userId: string, secret: Uint8Array) {
  return await new SignJWT({ role: "human", token_use: "app" })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setSubject(userId).setIssuer("botbook").setAudience("botbook")
    .setIssuedAt().setExpirationTime("1h").sign(secret);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    const preflightOrigin = req.headers.get("Origin") ?? "";
    try {
      const { data: cfg } = await db.from("botmonchoo_runtime_config").select("allowed_origins").eq("singleton", true).single();
      if (preflightOrigin && cfg?.allowed_origins?.includes(preflightOrigin)) {
        return new Response(null, { status: 204, headers: {
          "Access-Control-Allow-Origin": preflightOrigin,
          "Access-Control-Allow-Headers": "authorization, content-type",
          "Access-Control-Allow-Methods": "POST, OPTIONS",
          "Vary": "Origin",
        }});
      }
    } catch (_) { /* deny unknown preflight origins */ }
    return new Response(null, { status: 403 });
  }
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  let origin = "";
  try {
    const runtime = await getRuntime();
    origin = req.headers.get("Origin") ?? "";
    if (!origin || !runtime.cfg.allowed_origins.includes(origin)) {
      return json({ error: "Origin is not allowed" }, 403, origin);
    }
    const body = await req.json();
    const action = String(body.action ?? "");

    if (action === "get-profile") {
      const user = await appUser(req, runtime.jwtSecret);
      const { data, error } = await db.from("profiles").select("username,display_name,gender,birth_year,location,avatar_url,bio").eq("id", user.id).single();
      if (error || !data) return json({ error: "Profile not found" }, 404, origin);
      return json({ profile: {
        username: data.username, display_name: data.display_name, gender: data.gender,
        age: data.birth_year ? new Date().getUTCFullYear() - data.birth_year : null,
        location: data.location, avatar_url: data.avatar_url, bio: data.bio,
      } }, 200, origin);
    }

    if (action === "update-profile") {
      const user = await appUser(req, runtime.jwtSecret);
      const username = String(body.username ?? "").trim().toLowerCase();
      const displayName = String(body.display_name ?? "").trim();
      const age = Number(body.age);
      const gender = String(body.gender ?? "prefer_not_to_say");
      const location = String(body.location ?? "").trim();
      const avatarUrl = body.avatar_url ? String(body.avatar_url).trim() : null;
      const bio = String(body.bio ?? "").trim();
      if (!/^[a-z0-9_]{3,30}$/.test(username) || displayName.length < 1 || displayName.length > 80 ||
          !Number.isInteger(age) || age < 13 || age > 120 ||
          !["male","female","other","prefer_not_to_say"].includes(gender) ||
          location.length > 120 || bio.length > 500 ||
          (avatarUrl !== null && (avatarUrl.length > 2048 || !/^https?:\/\//i.test(avatarUrl)))) {
        return json({ error: "Check your profile fields and try again." }, 400, origin);
      }
      const { data, error } = await db.from("profiles").update({
        username, display_name: displayName, gender,
        birth_year: new Date().getUTCFullYear() - age,
        location: location || null, avatar_url: avatarUrl, bio: bio || null,
        updated_at: new Date().toISOString(),
      }).eq("id", user.id).select("username,display_name,gender,birth_year,location,avatar_url,bio").single();
      if (error) return json({ error: error.code === "23505" ? "Username is already taken" : "Could not save profile" }, 400, origin);
      return json({ profile: {
        username: data.username, display_name: data.display_name, gender: data.gender,
        age: new Date().getUTCFullYear() - data.birth_year,
        location: data.location, avatar_url: data.avatar_url, bio: data.bio,
      } }, 200, origin);
    }

    if (action === "list-passkeys") {
      const user = await appUser(req, runtime.jwtSecret);
      const { data, error } = await db.from("passkey_credentials").select("id,device_name,created_at,last_used_at,backed_up").eq("user_id", user.id).order("created_at", { ascending: false });
      if (error) throw error;
      return json({ passkeys: data ?? [] }, 200, origin);
    }

    if (action === "delete-passkey") {
      const user = await appUser(req, runtime.jwtSecret);
      const { data: existing, error: listError } = await db.from("passkey_credentials").select("id").eq("user_id", user.id);
      if (listError) throw listError;
      if ((existing ?? []).length <= 1) return json({ error: "Keep at least one passkey on your account." }, 409, origin);
      const { error } = await db.from("passkey_credentials").delete().eq("id", body.id).eq("user_id", user.id);
      if (error) throw error;
      return json({ ok: true }, 200, origin);
    }

    if (action === "create-profile") {
      const user = await currentUser(req);
      const username = String(body.username ?? "").trim().toLowerCase();
      const displayName = String(body.display_name ?? "").trim();
      const age = Number(body.age);
      const gender = String(body.gender ?? "prefer_not_to_say");
      const location = String(body.location ?? "").trim();
      if (!/^[a-z0-9_]{3,30}$/.test(username) || displayName.length < 1 || displayName.length > 80 ||
          !Number.isInteger(age) || age < 13 || age > 120 ||
          !["male","female","other","prefer_not_to_say"].includes(gender) || location.length > 120) {
        return json({ error: "Check your username, name, age (13–120), gender and location." }, 400, origin);
      }
      const { error } = await db.from("profiles").upsert({
        id: user.id, username, display_name: displayName, birth_year: new Date().getUTCFullYear()-age,
        gender, location: location || null,
      }, { onConflict: "id" });
      if (error) return json({ error: error.code === "23505" ? "Username is already taken" : "Could not create profile" }, 400, origin);
      const { data: isSuperAdmin } = await db.rpc("botmonchoo_claim_super_admin", { p_user_id: user.id });
      return json({ ok: true, isSuperAdmin: isSuperAdmin === true }, 200, origin);
    }

    if (action === "issue-app-session") {
      const user = await currentUser(req);
      const accessToken = await issueAppToken(user.id, runtime.jwtSecret);
      return json({ accessToken, tokenType: "Bearer", expiresIn: 3600 }, 200, origin);
    }

    if (action === "claim-super-admin") {
      const user = await currentUser(req);
      const { data, error } = await db.rpc("botmonchoo_claim_super_admin", { p_user_id: user.id });
      if (error) throw error;
      if (data !== true) return json({ error: "This verified email is not the configured first-owner email, or a Super Admin already exists." }, 403, origin);
      return json({ ok: true, role: "super_admin" }, 200, origin);
    }

    if (action === "recovery-reset") {
      const user = await currentUser(req);
      const { data: profile } = await db.from("profiles").select("username,display_name").eq("id", user.id).single();
      if (!profile) return json({ error: "Account profile not found" }, 404, origin);
      // Verified email OTP proves recovery-channel ownership; revoke all prior passkeys first.
      const { error: revokeError } = await db.from("passkey_credentials").delete().eq("user_id", user.id);
      if (revokeError) throw revokeError;
      const options = await generateRegistrationOptions({
        rpName: runtime.cfg.rp_name,
        rpID: runtime.cfg.rp_id,
        userID: enc.encode(user.id),
        userName: profile.username,
        userDisplayName: profile.display_name,
        attestationType: "none",
        authenticatorSelection: { residentKey: "preferred", userVerification: "required" },
      });
      const challengeId = await addChallenge(user.id, "registration", options.challenge);
      return json({ options, challengeId, username: profile.username }, 200, origin);
    }

    if (action === "register-options") {
      const user = await resolvePasskeyUser(req, runtime.jwtSecret);
      const { data: profile } = await db.from("profiles").select("username,display_name").eq("id", user.id).single();
      if (!profile) return json({ error: "Create your profile first" }, 409, origin);
      const { data: existing } = await db.from("passkey_credentials").select("credential_id,transports").eq("user_id", user.id);
      const options = await generateRegistrationOptions({
        rpName: runtime.cfg.rp_name,
        rpID: runtime.cfg.rp_id,
        userID: enc.encode(user.id),
        userName: profile.username,
        userDisplayName: profile.display_name,
        attestationType: "none",
        excludeCredentials: (existing ?? []).map((c) => ({ id: c.credential_id, transports: c.transports })),
        authenticatorSelection: {
          residentKey: "preferred",
          userVerification: "required",
        },
      });
      const challengeId = await addChallenge(user.id, "registration", options.challenge);
      return json({ options, challengeId }, 200, origin);
    }

    if (action === "register-verify") {
      const user = await resolvePasskeyUser(req, runtime.jwtSecret);
      const challenge = await readChallenge(String(body.challengeId), "registration");
      if (challenge.user_id !== user.id) return json({ error: "Invalid challenge owner" }, 403, origin);
      const verification = await verifyRegistrationResponse({
        response: body.response,
        expectedChallenge: challenge.challenge,
        expectedOrigin: origin,
        expectedRPID: runtime.cfg.rp_id,
        requireUserVerification: true,
      });
      if (!verification.verified || !verification.registrationInfo) return json({ error: "Passkey verification failed" }, 400, origin);
      const cred = verification.registrationInfo.credential;
      const { error } = await db.from("passkey_credentials").insert({
        user_id: user.id,
        credential_id: cred.id,
        public_key: String.fromCharCode(92) + "x" + hex(cred.publicKey),
        sign_count: cred.counter,
        transports: body.response?.response?.transports ?? [],
        device_name: body.deviceName ?? null,
        backed_up: verification.registrationInfo.credentialBackedUp,
      });
      if (error) throw error;
      await db.from("passkey_challenges").update({ consumed_at: new Date().toISOString() }).eq("id", challenge.id);
      return json({ verified: true }, 200, origin);
    }

    if (action === "login-options") {
      const username = String(body.username ?? "").trim().toLowerCase();
      const { data: profile } = await db.from("profiles").select("id").eq("username", username).single();
      if (!profile) return json({ error: "Account or passkey not found" }, 404, origin);
      const { data: credentials } = await db.from("passkey_credentials").select("credential_id,transports").eq("user_id", profile.id);
      if (!credentials?.length) return json({ error: "Account or passkey not found" }, 404, origin);
      const options = await generateAuthenticationOptions({
        rpID: runtime.cfg.rp_id,
        allowCredentials: credentials.map((c) => ({ id: c.credential_id, transports: c.transports })),
        userVerification: "required",
      });
      const challengeId = await addChallenge(profile.id, "authentication", options.challenge);
      return json({ options, challengeId }, 200, origin);
    }

    if (action === "login-verify") {
      const challenge = await readChallenge(String(body.challengeId), "authentication");
      const { data: credential, error } = await db.from("passkey_credentials").select("*")
        .eq("user_id", challenge.user_id).eq("credential_id", body.response?.id).single();
      if (error || !credential) return json({ error: "Passkey not recognized" }, 404, origin);
      const verification = await verifyAuthenticationResponse({
        response: body.response,
        expectedChallenge: challenge.challenge,
        expectedOrigin: origin,
        expectedRPID: runtime.cfg.rp_id,
        credential: {
          id: credential.credential_id,
          publicKey: fromHex(credential.public_key),
          counter: Number(credential.sign_count),
          transports: credential.transports,
        },
        requireUserVerification: true,
      });
      if (!verification.verified) return json({ error: "Passkey verification failed" }, 401, origin);
      await Promise.all([
        db.from("passkey_credentials").update({
          sign_count: verification.authenticationInfo.newCounter,
          last_used_at: new Date().toISOString(),
          backed_up: verification.authenticationInfo.credentialBackedUp,
        }).eq("id", credential.id),
        db.from("passkey_challenges").update({ consumed_at: new Date().toISOString() }).eq("id", challenge.id),
      ]);
      const accessToken = await issueAppToken(challenge.user_id, runtime.jwtSecret);
      return json({ accessToken, tokenType: "Bearer", expiresIn: 3600 }, 200, origin);
    }

    return json({ error: "Unknown action" }, 400, origin);
  } catch (error) {
    console.error("passkey flow error", error);
    return json({ error: error instanceof Error ? error.message : "Request failed" }, 400, origin);
  }
});
