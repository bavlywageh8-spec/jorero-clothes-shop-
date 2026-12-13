# jorero SQL files (run in this order)

Open Supabase > **SQL Editor** > New query. For each file: paste it, click **Run**.

| # | File | What it is for |
|---|---|---|
| 1 | `01-tables.sql` | all tables. **Run first.** |
| 2 | `02-product-prices-discounts-stock.sql` | edit price, discount %, stock in the admin |
| 3 | `03-new-arrivals.sql` | New Arrivals only for products you mark New |
| 4 | `04-best-selling.sql` | Best Sellers flag, sales view, auto-mark function |
| 5 | `05-product-page-layout-and-photos.sql` | Suit/Standard page, size guide, extra photos, SKU, tags |
| 6 | `06-outfit-builder.sql` | "Build your fit" tops and bottoms |
| 7 | `07-whatsapp-support-chat.sql` | WhatsApp button inside the support chat |
| 8 | `08-default-store-settings.sql` | first settings row |
| 9 | `09-speed-indexes.sql` | speed |
| 10 | `10-security-rls.sql` | security. **Run last.** |

Every file is safe to run again. If you only need one feature later, run just that file (after file 1).
