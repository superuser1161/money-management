# Daniel

A personal budget tracker that runs locally in the browser. Optional Supabase sync keeps the same budget available on more than one device.

## Requirements

- Node.js 20+
- npm

## Setup

```bash
npm install
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173`).

Cloud sync is optional. Without env vars the app works entirely offline from `localStorage`.

### Environment

Copy the example file and add your Supabase project values:

```bash
cp .env.example .env.local
```

| Variable | Where to find it |
| --- | --- |
| `VITE_SUPABASE_URL` | Supabase → Project Settings → API |
| `VITE_SUPABASE_ANON_KEY` | same page (anon / public key) |

`.env.local` is gitignored. Do not commit real keys, and never put the `service_role` key in this app — the client only needs the anon key with RLS enabled.

For production (e.g. Vercel), set the same variables in the host’s environment settings.

## Cloud sync

1. Create a project at [supabase.com](https://supabase.com).
2. Run [`supabase/migrations/20260727120000_user_budgets.sql`](supabase/migrations/20260727120000_user_budgets.sql) in the SQL Editor. If you already granted table access to `anon`, also run [`20260729120000_revoke_anon_grants.sql`](supabase/migrations/20260729120000_revoke_anon_grants.sql).
3. Fill in `.env.local`, then restart the dev server (or rebuild for a deploy).
4. Create an account on one device, sign in with the same account on others.
5. Under **Authentication → URL configuration**, add your origins (local and production) to **Redirect URLs** so password-reset links work.

Password reset is on the sign-in screen. Change password from **More → Cloud sync** while signed in.

Optional email branding: paste [`supabase/templates/confirm-signup.html`](supabase/templates/confirm-signup.html) into **Authentication → Email Templates**. Notes are in [`supabase/templates/README.md`](supabase/templates/README.md).

For a single-user setup you can turn off **Confirm email** under Authentication → Providers → Email so signup signs you in right away.

Sync is last-write-wins. Prefer editing on one device at a time. JSON/CSV backup under **More → Backup** is still available if you want a file copy.

## What it covers

**Money in / out** — category-first entry, custom categories, multiple accounts (cash, credit, loan, asset), transfers, payees, splits, tags, and receipt photos.

**Budgeting** — envelope-style Ready to Assign, category budgets with rollover.

**Planning** — recurring rules (weekly, monthly, yearly, or every N days), scheduled one-offs, goals, debt payoff (snowball / avalanche), and subscription hints from payee history.

**Review** — Activity search and filters, bulk edit/delete, insights, cashflow calendar, and reports (trends, net worth, merchants, tax-relevant spend, print).

**Privacy & access** — hide balances, optional PIN, light/dark/system themes, installable PWA with offline shell.

**Import / export** — JSON backup, CSV, bank CSV with column mapping and duplicate skip.

## Build / PWA

```bash
npm run build
npm run preview
```

Use the browser’s install / “Add to Home Screen” option after opening the preview URL. Assets cache after the first visit; transaction data already lives in `localStorage`, so it stays available offline and syncs again when you’re signed in and online.

On Chrome/Android, **More → Backup → Choose replace file** can overwrite the same daily backup file. Clearing site data still wipes `localStorage` — keep that backup somewhere safe.

## Stack

React, TypeScript, Vite, Tailwind CSS v4, Framer Motion, Recharts, Radix Select/Popover, React Day Picker, Sonner, Lucide, Supabase (optional), IBM Plex.
