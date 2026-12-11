# jorero on Supabase (admin page, products, orders)

GitHub Pages shows your shop. Supabase holds the database and runs the "api" function
that the admin page talks to. You need **2 files** and **5 settings**.

## The 2 files
| File | Where it goes in Supabase |
|---|---|
| `jorero-all.sql` | **SQL Editor** -> New query -> paste everything -> **Run** |
| `index.ts` (from `supabase/functions/api/index.ts`) | **Edge Functions** -> Deploy a new function -> name it exactly **`api`** -> paste -> Deploy |

When you deploy the function, turn **OFF** "Verify JWT" (the admin login uses its own login, not Supabase's).

## The 5 settings (Edge Functions -> Secrets)
| Name | Value |
|---|---|
| `DATABASE_URL` | Supabase -> Connect -> **Transaction pooler** string. Replace `[YOUR-PASSWORD]` with your database password (if it has symbols like `@` or `#`, write them as `%40`, `%23`). |
| `ADMIN_EMAIL` | the email you will use to open the admin page |
| `ADMIN_PASSCODE` | a strong password (6+ characters) for the admin page |
| `SESSION_SECRET` | any long random text (30+ letters and numbers) |
| `CORS_ORIGIN` | your site address, for example `https://yourname.github.io` (optional) |

## Connect GitHub Pages to Supabase
GitHub repo -> Settings -> Secrets and variables -> Actions -> **Variables** -> New variable:
- Name: `VITE_API_URL`
- Value: `https://YOUR-PROJECT-REF.supabase.co/functions/v1`

Then open the Actions tab and re-run "Deploy jorero to GitHub Pages".

## Test
Open `https://YOUR-PROJECT-REF.supabase.co/functions/v1/api/health` in the browser.
You should see `{"ok":true,...}`. Then open your shop, tap the jorero logo 5 times, and sign in.

## Notes
- Live chat uses short refreshes (about every 4 seconds) instead of WebSockets.
- Online card payments stay locked until a payment gateway is connected.
- Never put your database password or service_role key in GitHub.
