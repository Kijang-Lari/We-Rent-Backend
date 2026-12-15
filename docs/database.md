# Database — Team 1 (Number of Review & Overall Fitting)

This backend uses **PostgreSQL (Supabase)** through **Prisma 7** with the
`@prisma/adapter-pg` driver adapter.

Team 1 uses two tables: `Product` (the information shown on the Product
Detail Page) and `Review` (product link + optional fit feedback). Rating,
review text, media and other Team 2 data are intentionally **not** part of
this schema.

## Environment variables

Copy `.env.example` to `.env` and fill in the values. Never commit `.env`.

| Variable       | Used by                          | Notes |
|----------------|----------------------------------|-------|
| `PORT`         | NestJS app                       | Local default in `.env.example` is `3001` (the Next.js frontend uses `3000`). On Render, Render sets it. Falls back to `3000` if unset. |
| `DATABASE_URL` | NestJS app, seed script, Prisma CLI (fallback) | Runtime connection. On Supabase this may be the pooler URL. |
| `DIRECT_URL`   | Prisma CLI only (optional)       | Direct or session-pooler connection (port **5432**) for migrations. Supabase's transaction pooler (port 6543) is not suitable for migrations. If empty, the CLI uses `DATABASE_URL`. |
| `CORS_ORIGINS` | NestJS app                       | Comma-separated browser origins allowed by CORS, for example `https://your-app.vercel.app`. If empty, cross-origin browser requests are blocked. |

`src/main.ts` and `prisma/seed.ts` load `.env` with Node's built-in
`process.loadEnvFile()`. Variables already set in the shell are not overwritten.

## Schema

`prisma/schema.prisma`:

- `Product` — `id` (UUID string), plus `name`, `description`, `rentalPrice`
  (whole rupiah for one rental of `rentalDurationDays` days),
  `rentalDurationDays`, `imageUrl` and `createdAt`, added by migration
  `20261211140000_add_product_details`. The detail columns are nullable so
  products created before them stay valid; the demo seed fills them.
- `Review` — `id`, `productId` → `Product.id`, `fitFeedback`
  (`RUNS_SMALL | TRUE_TO_SIZE | RUNS_LARGE`, **nullable**), `createdAt`.
- Index `Review_productId_idx` on `Review.productId`: both the review count and
  the fit distribution filter reviews by product, and PostgreSQL does not index
  foreign-key columns automatically.

## Security (Supabase Data API)

Supabase exposes tables in `public` through its Data API (REST/GraphQL) using
the `anon` and `authenticated` roles. In the Team 1 project, default privileges
for tables created by `postgres` grant those roles broad access, and tables
created by a migration may not get Row Level Security (RLS) automatically.

Team 1 data is served only by the NestJS backend through its direct database
connection, so migration `20261211110000_secure_team1_tables`:

- enables RLS on `Product`, `Review` and `_prisma_migrations`, with **no
  policies** (roles subject to RLS see no rows);
- revokes all table privileges on those tables from `anon` and `authenticated`;
- leaves `service_role` privileges and global default privileges unchanged.

Resulting access:

| Role | Access to `Product`, `Review` and `_prisma_migrations` |
|---|---|
| `anon`, `authenticated` (Data API) | None: `permission denied` |
| `service_role` | Privileges unchanged; server-side key only. Bypasses RLS (`BYPASSRLS`, verified on the Team 1 project) |
| `DATABASE_URL` role (backend and Prisma migrations; table owner) | Full access; RLS does not apply to the owner |

Do not use `FORCE ROW LEVEL SECURITY` on these tables: it would apply RLS to the
owner and hide all rows from the backend. Exposing data through the Data API
later requires an explicit `GRANT` plus RLS policies in a new migration.

The revokes are skipped automatically on PostgreSQL databases without the
Supabase roles (local databases, CI). Any future table, sequence or function
created in `public` may receive Supabase's default privileges again and then
needs the same treatment in its migration.

## Migrations

The config file is named `prisma7.config.ts`, so every Prisma CLI command needs
`--config prisma7.config.ts`.

```bash
# Validate the schema (no database access)
npx prisma validate --config prisma7.config.ts

# Read-only: which migrations are applied to the database?
npx prisma migrate status --config prisma7.config.ts

# Read-only: print the SQL that would bring the database to the schema
npx prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --script --config prisma7.config.ts

# Apply pending migrations (WRITES to the database — shared DB: get approval first)
npx prisma migrate deploy --config prisma7.config.ts
```

Rules for the shared Supabase database:

- Use **`migrate deploy`** to apply migrations. It never resets data, and it
  refuses to run on a non-empty database that has no migration history.
- **Do not** run `prisma migrate dev`, `prisma db push` or `prisma migrate reset`
  against the shared database. `migrate dev` can offer to reset (delete) all
  data when it detects drift.
- `prisma db pull` without `--print` overwrites `schema.prisma`.
- `migrate status` prints the database host; remove that line before sharing
  the output.

To create a future migration, change `schema.prisma`, then generate the SQL
from the (up-to-date) database without writing to it:

```bash
npx prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --script --config prisma7.config.ts
```

Review the output and save it as
`prisma/migrations/<YYYYMMDDHHMMSS>_<name>/migration.sql`. Avoid
`--from-migrations`: it needs a shadow database, which Prisma would create on
the configured server.

## Demo seed

`prisma/seed.ts` inserts six demo products and 34 demo reviews that cover
the review-summary scenarios, and fills the product details (name,
description, rental price and duration, image URL) of the six demo products
(see "Demo product collection" below).

The reviews come from Kak Anton's fixture `all-products-reviews.seed.json`;
the expected API results are in `all-products-summary.expected.json`. Only
`id`, `productId`, `fitFeedback` and `createdAt` are stored; the fixture's
`reviewerName`, `rating` and `comment` are not part of this schema.

```bash
npm run seed               # read-only dry run: checks data, prints the plan
npm run seed -- --apply    # inserts demo data (shared DB: get approval first)
```

`npm run seed` builds the project and runs `dist/prisma/seed.js` from the
project root.

Safety behaviour:

- Default mode only runs `SELECT` queries.
- Fixed IDs make it idempotent: re-running inserts nothing new.
  - Products: `00000000-0000-4000-a000-00000000000N`.
  - Reviews (taken from the fixture): `20000000-0000-4000-a000-000000000NRR`
    for products 1 and 3–6 (`N` = product, `RR` = review, e.g. `…000000000305`);
    product 2 uses `10000000-0000-4000-a000-00000000000R` (`R` = 1–6), as in the
    fixture.
  - The previous 20-review demo seed used `00000000-0000-4000-bPPP-…` review
    IDs. Those rows are not in the plan, so a database that still has them
    makes the seed stop (see below); replace them once with the legacy
    reconciliation below.
- Writes run in one transaction. Inserts use `createMany` +
  `skipDuplicates`. The normal seed never deletes rows.
- The only update fills the details of a demo product whose detail columns
  are all empty; the `UPDATE` repeats that condition, so details edited by the
  team are never overwritten.
- It stops without writing anything if a demo product already has reviews
  that are not in the plan, if a demo review ID exists with a different
  `productId`, `fitFeedback` or `createdAt` (compared to the millisecond), or
  if a demo product's details have already been edited.

| Product | Reviews (`fitFeedback`) | reviewCount | totalResponses | Distribution S/T/L % | overallFit |
|---|---|---|---|---|---|
| `…001` runs small | RUNS_SMALL ×3, TRUE_TO_SIZE, RUNS_LARGE, null | 6 | 5 | 60/20/20 | `RUNS_SMALL` |
| `…002` true to size | TRUE_TO_SIZE ×3, RUNS_SMALL, RUNS_LARGE, null | 6 | 5 | 20/60/20 | `TRUE_TO_SIZE` |
| `…003` true to size, non-even split | TRUE_TO_SIZE ×4, RUNS_SMALL, RUNS_LARGE, null | 7 | 6 | 17/67/17 (see note) | `TRUE_TO_SIZE` |
| `…004` runs large | RUNS_LARGE ×3, RUNS_SMALL, TRUE_TO_SIZE, null | 6 | 5 | 20/20/60 | `RUNS_LARGE` |
| `…005` two-way tie | RUNS_SMALL ×2, TRUE_TO_SIZE ×2, RUNS_LARGE, null | 6 | 5 | 40/40/20 | `MIXED` |
| `…006` no fit feedback | null ×3 | 3 | 0 | 0/0/0 | `null` |

Note on `…003`: 1/6 and 4/6 are not whole percentages. The rule below gives
17/67/17 (total 101). `all-products-summary.expected.json` expects
16.67/66.67/16.67 (two decimals), which the rule below and the integer
`distribution` fields of the API response do not produce. Pending team
confirmation; the other five products give the same values under both.

Business rules: `reviewCount` includes null `fitFeedback`; `totalResponses`
excludes it; percentage = `Math.round(count / totalResponses * 100)`; no fit
data → `overallFit = null`; tied highest categories → `MIXED`.

### One-time legacy reconciliation

A database seeded with the previous 20-review dataset cannot take the 34-review
seed: the normal seed stops on the old reviews. The opt-in
`--reconcile-legacy` mode replaces them once. It is separate from the normal
seed and changes none of its checks.

```bash
npm run seed -- --reconcile-legacy           # read-only: prints what would be deleted and inserted
npm run seed -- --reconcile-legacy --apply   # writes (shared DB: explicit approval first)
```

- It deletes only the 20 legacy reviews whose `id`, `productId` and
  `fitFeedback` exactly match the previous seed (products `…002`–`…006`). Their
  `createdAt` was set by the database, so it is not compared.
- It stops without writing if any other review exists on a demo product, if a
  legacy review was changed, if only some of the 20 are present, if a demo
  product is missing, or if demo product details were edited.
- With `--apply`, everything runs in one `Serializable` transaction: the
  checks are repeated, then the legacy reviews are deleted, details that are
  still empty are filled, and the 34 reviews are inserted. Before committing it
  verifies 6 products, the expected review total, all 34 reviews matching the
  plan (including `createdAt`), no legacy reviews left and the product
  details. Any failure rolls the whole transaction back.
- Products are never created, deleted or overwritten in this mode.
- Running it again after success changes nothing (no legacy reviews left).

### Demo product collection

The six demo products form a small, coherent demo collection for the Product
Detail Page; they do not define what WeRent rents. Their presentation follows
the PRD's Product Detail Page reference: one model wearing the garment,
full length, on a light studio background, with the price shown as
"Rp300.000/4 Day". Names and descriptions describe only what the photos show;
no fabric, designer or size information is claimed.

Prices: Rp300.000 / 4 days is the PRD's example; every other price is a demo
value, not approved commercial pricing.

Images: photos by Threads Atelier (@thethreadsatelier) on Unsplash, free to use
under the [Unsplash License](https://unsplash.com/license) (attribution not
required, given here as credit). `imageUrl` stores the photo's
`images.unsplash.com` address; no images are stored in this project.

| Product | Name | Demo price | Photo |
|---|---|---|---|
| `…001` | Lilac Embroidered Maxi Dress | Rp250.000 / 4 days (demo value) | [unsplash.com/photos/SS7F1edhgnk](https://unsplash.com/photos/woman-in-a-long-purple-dress-with-white-trim-SS7F1edhgnk) |
| `…002` | Blush Pink Ruffle Kaftan | Rp300.000 / 4 days (PRD example) | [unsplash.com/photos/dxuLyhhkKNo](https://unsplash.com/photos/woman-in-a-pink-ruffled-kaftan-with-floral-embroidery-dxuLyhhkKNo) |
| `…003` | Maroon Embroidered Maxi Dress | Rp325.000 / 4 days (demo value) | [unsplash.com/photos/T52q5osAwTs](https://unsplash.com/photos/woman-in-a-maroon-dress-with-floral-embroidery-T52q5osAwTs) |
| `…004` | Sky Blue Embellished Maxi Dress | Rp275.000 / 4 days (demo value) | [unsplash.com/photos/_madJct1vGk](https://unsplash.com/photos/woman-in-light-blue-dress-with-embellishments-_madJct1vGk) |
| `…005` | Navy Cape Maxi Dress | Rp350.000 / 4 days (demo value) | [unsplash.com/photos/Lmb_bQVE7ks](https://unsplash.com/photos/woman-in-a-flowing-navy-blue-dress-with-embellished-neckline-Lmb_bQVE7ks) |
| `…006` | White Embroidered Maxi Dress | Rp250.000 / 4 days (demo value) | [unsplash.com/photos/2yOYPC5JBxQ](https://unsplash.com/photos/woman-in-a-long-white-dress-with-embroidered-pattern-2yOYPC5JBxQ) |

## Product API

Public, read-only endpoints for the Product Detail Page. They ignore the
`Authorization` header. The review summary
(`GET /products/:productId/review-summary`) is a separate endpoint and is
unchanged.

| Endpoint | Response | Errors |
|---|---|---|
| `GET /products?page=1&limit=20` | `{ data: [{ id, name, rentalPrice, rentalDurationDays, imageUrl }], meta: { page, limit, total, totalPages } }`, newest first | `400` if `page` < 1 or `limit` is not 1–50 |
| `GET /products/:id` | `{ id, name, description, rentalPrice, rentalDurationDays, imageUrl, createdAt }` | `400` if `id` is not a UUID, `404` if not found |

Detail fields and `imageUrl` can be `null`.

### Frontend integration note (CORS)

CORS is enabled in `src/main.ts`. Allowed origins come only from
`CORS_ORIGINS` (comma-separated, trailing slashes ignored); no frontend URL is
hardcoded. If `CORS_ORIGINS` is empty, browsers block cross-origin requests.
HTTP methods are not restricted (the `cors` package default: `GET`, `HEAD`,
`PUT`, `PATCH`, `POST`, `DELETE`, plus `OPTIONS` preflight). Credentials
(cookies) are not enabled because there is no cookie-based authentication yet.
Agree the exact frontend origins with the team before setting the variable.

## Deploying to Render

The backend runs on Render as a Web Service. The frontend is hosted separately
on Vercel.

| Render setting | Value |
|----------------|-------|
| Build command  | `npm ci && npx prisma generate --config prisma7.config.ts && npm run build` |
| Start command  | `npm run start:prod` (runs `dist/src/main.js`) |
| Health check   | `GET /` |
| Node.js        | `^22.12.0` (from `engines` in `package.json`; a `NODE_VERSION` env var on Render overrides it) |

Do not set `NODE_ENV=production` for the build: `npm ci` would then skip the
dev dependencies (`prisma`, `@nestjs/cli`, `typescript`) that the build needs.

Render environment variables:

| Variable       | Required | Value |
|----------------|----------|-------|
| `DATABASE_URL` | Yes      | Supabase **Session pooler** connection string (see below). |
| `CORS_ORIGINS` | Yes      | Verified frontend origin(s), comma-separated. |
| `PORT`         | No       | Set by Render automatically. |
| `DIRECT_URL`   | No       | Leave unset on Render; migrations are not run from Render. |

### Supabase connection for Render

Use the shared pooler (Supavisor) in **session mode**:

- Render is a persistent server with IPv4 outbound traffic. Supabase's direct
  host (`db.<project-ref>.supabase.co`) is IPv6-only unless the IPv4 add-on is
  enabled, while the shared pooler is IPv4. Supabase recommends the session
  pooler for persistent backends on IPv4-only networks; transaction mode is
  aimed at serverless functions.
- Session mode supports prepared statements. Transaction mode (port 6543) does
  not, and the `pgbouncer=true` workaround is documented for Prisma's own
  connection, not for the `@prisma/adapter-pg` driver this app uses.

Connection settings (copy the string from the Supabase dashboard: **Connect** →
**Session pooler**; never commit it):

- Format: `postgresql://postgres.<project-ref>:<password>@<pooler-host>:5432/postgres`
- User name: `postgres.<project-ref>` (the pooler needs the project ref).
- Port: `5432` on the pooler host (port `6543` is transaction mode).
- No `pgbouncer=true` parameter is needed in session mode.

Things to watch on the first deploy:

- Each app instance opens one `pg` pool (up to 10 connections by default), and
  in session mode each one holds a database connection. One Render instance
  is fine; if Supabase reports "max clients reached", lower the pool size in a
  follow-up change.
- If the URL that works locally raises an SSL certificate error on Render,
  fix it in the environment variable, not in code.

### Migrations in production

Migrations are not part of the Render build or start command. Apply them
manually, with team approval, from a developer machine:

```bash
npx prisma migrate status --config prisma7.config.ts   # read-only
npx prisma migrate deploy --config prisma7.config.ts   # writes: approval first
```
