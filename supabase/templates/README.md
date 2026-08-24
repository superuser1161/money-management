# Supabase email templates

Branded HTML for Authentication emails. Paste into the Supabase Dashboard — hosted projects do not load these files automatically.

## Confirm signup

1. Open [Supabase Dashboard](https://supabase.com/dashboard) → your project
2. **Authentication** → **Email Templates** → **Confirm signup**
3. **Subject:** `Confirm your Daniel account`
4. Replace the body with the contents of [`confirm-signup.html`](confirm-signup.html)
5. Save

Also set **Authentication → URL Configuration**:

- **Site URL** → your live app (e.g. `https://your-app.vercel.app`) or local `http://localhost:5173`
- **Redirect URLs** → include `http://localhost:5173/**` and your Vercel URL `https://….vercel.app/**`

## Brand notes

- Accent `#9f1d24` / mark `#b91c1c` — matches the Daniel app
- Solid colors only (no gradients) for reliable email clients
- Uses `{{ .ConfirmationURL }}` and `{{ .Email }}` Supabase variables
