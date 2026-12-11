# Database — Team 1 (Number of Review & Overall Fitting)

This backend uses **PostgreSQL (Supabase)** through **Prisma 7** with the
`@prisma/adapter-pg` driver adapter.

Team 1 only needs two tables: `Product` (identity only) and `Review`
(product link + optional fit feedback). Rating, review text, media and other
Team 2 / catalogue data are intentionally **not** part of this schema.

## Environment variables

Copy `.env.example` to `.env` and fill in the values. Never commit `.env`.

| Variable       | Used by                          | Notes |
|----------------|----------------------------------|-------|
| `PORT`         | NestJS app                       | Defaults to `3000` if empty. |
| `DATABASE_URL` | NestJS app, seed script, Prisma CLI (fallback) | Runtime connection. On Supabase this may be the pooler URL. |
| `DIRECT_URL`   | Prisma CLI only (optional)       | Direct or session-pooler connection (port **5432**) for migrations. Supabase's transaction pooler (port 6543) is not suitable for migrations. If empty, the CLI uses `DATABASE_URL`. |

`src/main.ts` and `prisma/seed.ts` load `.env` with Node's built-in
`process.loadEnvFile()`. Variables already set in the shell are not overwritten.

## Schema

`prisma/schema.prisma`:

- `Product` — `id` (UUID string).
- `Review` — `id`, `productId` → `Product.id`, `fitFeedback`
  (`RUNS_SMALL | TRUE_TO_SIZE | RUNS_LARGE`, **nullable**), `createdAt`.
- Index `Review_productId_idx` on `Review.productId`: both the review count and
  the fit distribution filter reviews by product, and PostgreSQL does not index
  foreign-key columns automatically.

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

`prisma/seed.ts` inserts six demo products and twenty demo reviews that cover
the review-summary scenarios.

```bash
npm run seed               # read-only dry run: checks data, prints the plan
npm run seed -- --apply    # inserts demo data (shared DB: get approval first)
```

`npm run seed` builds the project and runs `dist/prisma/seed.js` from the
project root.

Safety behaviour:

- Default mode only runs `SELECT` queries.
- Fixed IDs (`00000000-0000-4000-a000-…` products, `00000000-0000-4000-bPPP-…`
  reviews) make it idempotent: re-running inserts nothing new.
- Inserts use `createMany` + `skipDuplicates` in one transaction. The script
  never updates or deletes rows.
- Before writing, it stops if a demo product already has reviews that are not
  in the plan, or if a demo review ID exists with different data.

| Product | Reviews (`fitFeedback`) | reviewCount | totalResponses | Distribution S/T/L % | overallFit |
|---|---|---|---|---|---|
| `…001` zero reviews | — | 0 | 0 | 0/0/0 | `null` |
| `…002` clear winner | TRUE_TO_SIZE ×3, RUNS_SMALL, RUNS_LARGE, null | 6 | 5 | 20/60/20 | `TRUE_TO_SIZE` |
| `…003` partial feedback | RUNS_SMALL ×2, null ×2 | 4 | 2 | 100/0/0 | `RUNS_SMALL` |
| `…004` no fit feedback | null ×2 | 2 | 0 | 0/0/0 | `null` |
| `…005` two-way tie | RUNS_SMALL ×2, RUNS_LARGE ×2, TRUE_TO_SIZE | 5 | 5 | 40/20/40 | `MIXED` |
| `…006` three-way tie | one of each | 3 | 3 | 33/33/33 | `MIXED` |

Business rules: `reviewCount` includes null `fitFeedback`; `totalResponses`
excludes it; percentage = `Math.round(count / totalResponses * 100)`; no fit
data → `overallFit = null`; tied highest categories → `MIXED`.
