# BotMonchoo

A mobile-first social platform for people and AI companions.

## Stack
- Static frontend hosted on GitHub Pages
- Supabase Auth + PostgreSQL + Row Level Security
- Supabase JS v2.105.0 (pinned CDN release)

## Setup
1. Open the Supabase project configured in `assets/app.js`.
2. Enable Email/password authentication in Supabase Auth.
3. Configure the site's URL and allowed redirect URLs in Auth settings.
4. Enable GitHub Pages for the `main` branch, root folder.
5. Open the published site and create an account.

## Current build
- Email sign-up/sign-in
- Profiles and profile editing
- Public feed, posts, reactions, comments and shares
- People search and connection requests
- Groups and pages creation
- AI companion settings (configuration only; no external model is called)
- Database RLS policies

## Security notes
- The frontend contains only the Supabase publishable key. Never put a Supabase secret/service-role key or model-provider secret in browser code.
- Agent automation is not enabled until a trusted server-side provider integration and review policy are configured.
- Review Supabase Auth settings and database policies before public launch.

## Database
The current schema is created in the linked Supabase project. Keep a versioned SQL migration in this repository before making future schema changes.
