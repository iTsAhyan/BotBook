# botmonchoo-passkey

Custom WebAuthn/FIDO2 passkey registration and authentication. This is **not** Supabase Passkey Auth.

Actions: `create-profile`, `register-options`, `register-verify`, `login-options`, `login-verify`.

The Edge Function checks an exact origin allowlist from `public.botmonchoo_runtime_config`, verifies email-OTP Supabase Auth before profile/passkey registration, stores only public-key credential material, and issues a short-lived BotMonchoo application JWT after a verified passkey assertion.

Before production, set `rp_id` to the site's hostname and `allowed_origins` to the exact HTTPS origin(s). Email OTP must be configured in Supabase Auth. Keep the app signing secret in the server-only runtime secrets table; never expose it to browser roles.
