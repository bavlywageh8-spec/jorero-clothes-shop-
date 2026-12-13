# jorero on Supabase (admin page, products, orders)

GitHub Pages shows your shop. Supabase holds the database and runs the "api" function
that the admin page talks to.

## Step 1 - the database (10 small SQL files)
Supabase -> **SQL Editor** -> New query. For each file: paste it, click **Run**. Run them in this order
(they are in the folder `database/sql/`):

| # | File | What it is for |
|---|---|---|
| 1 | `01-tables.sql` | all tables. **Run first.** |
| 2 | `02-product-prices-discounts-stock.sql` | edit price, discount % and stock in the admin |
| 3 | `03-new-arrivals.sql` | New Arrivals only for products you mark New |
| 4 | `04-best-selling.sql` | Best Sellers flag, sales view, auto-mark function |
| 5 | `05-product-page-layout-and-photos.sql` | Suit/Standard page, size guide, extra photos, SKU, tags |
| 6 | `06-outfit-builder.sql` | "Build your fit" tops and bottoms |
| 7 | `07-whatsapp-support-chat.sql` | WhatsApp button inside the support chat |
| 8 | `08-default-store-settings.sql` | first settings row |
| 9 | `09-speed-indexes.sql` | speed |
| 10 | `10-security-rls.sql` | security. **Run last.** |

## Step 2 - the server (1 file)
Supabase -> **Edge Functions** -> Deploy a new function -> name it exactly **`api`** -> paste the file
**`index.ts`** -> Deploy. Turn **OFF** "Verify JWT".

## Step 3 - the secrets (Edge Functions -> Secrets)
| Name | Value |
|---|---|
| `DATABASE_URL` | Supabase -> Connect -> **Transaction pooler** string. Replace `[YOUR-PASSWORD]` with your database password (symbols like `@` or `#` must be written as `%40`, `%23`). |
| `ADMIN_EMAIL` | the email you will use to open the admin page |
| `ADMIN_PASSCODE` | a strong password (6+ characters) for the admin page |
| `SESSION_SECRET` | any long random text (30+ letters and numbers) |
| `CORS_ORIGIN` | your site address, for example `https://yourname.github.io` (optional) |

## Step 4 - tell the shop where the server is
Open the file **`public/config.js`** in your GitHub repo (pencil icon) and paste your address:

    window.JORERO_CONFIG = { apiUrl: "https://YOUR-PROJECT-REF.supabase.co/functions/v1" };

Commit. Wait for the green check in the **Actions** tab, then refresh the site with Cmd + Shift + R.
(Instead of this file you can also use a GitHub Actions variable named `VITE_API_URL`.)

## Test
Open `https://YOUR-PROJECT-REF.supabase.co/functions/v1/api/health` in the browser. You should see `{"ok":true,...}`.
Then open your shop, tap the jorero logo 5 times, and sign in. If something is wrong, the sign-in page
now shows a **Connection test** that says exactly what to fix.

## Notes
- Live chat refreshes every few seconds instead of using WebSockets.
- Online card payments stay locked until a payment gateway is connected.
- Never put your database password or service_role key in GitHub.
