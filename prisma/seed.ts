/**
 * WeRent demo seed — data contoh untuk fitur review summary.
 *
 * Mode default = DRY RUN (read-only):
 *   - menghubungkan ke database dan menjalankan query baca saja
 *     (count + findMany), lalu menampilkan rencana insert.
 *   - berhenti jika product demo sudah punya review yang tidak sesuai
 *     rencana (ID lain, atau ID demo dengan data berbeda).
 *   - TIDAK menulis apa pun ke database.
 *
 * Mode --apply = menulis data demo:
 *   - createMany + skipDuplicates (INSERT ... ON CONFLICT DO NOTHING).
 *   - tidak pernah UPDATE / DELETE, jadi data tim yang sudah ada aman.
 *
 * Cara menjalankan (dari root project):
 *   npm run seed               -> dry run, read-only
 *   npm run seed -- --apply    -> insert data demo (butuh persetujuan Rio)
 *
 * Semua ID demo memakai pola tetap agar mudah dikenali dan idempotent:
 *   Product: 00000000-0000-4000-a000-00000000000N
 *   Review : 00000000-0000-4000-bPPP-00000000000R  (PPP = nomor product)
 */
import { existsSync } from 'node:fs';
import { PrismaPg } from '@prisma/adapter-pg';
import { FitFeedback, PrismaClient } from '../generated/prisma/client';

if (existsSync('.env')) {
  process.loadEnvFile('.env');
}

const { RUNS_SMALL, TRUE_TO_SIZE, RUNS_LARGE } = FitFeedback;

type SeedReview = {
  id: string;
  productId: string;
  fitFeedback: FitFeedback | null;
};

type SeedProduct = {
  id: string;
  scenario: string;
  reviews: SeedReview[];
};

const productId = (n: number): string =>
  `00000000-0000-4000-a000-${String(n).padStart(12, '0')}`;

const reviewId = (product: number, review: number): string =>
  `00000000-0000-4000-b${String(product).padStart(3, '0')}-${String(review).padStart(12, '0')}`;

// Membuat satu product demo beserta review-nya dengan ID yang stabil.
function demoProduct(
  n: number,
  scenario: string,
  feedback: (FitFeedback | null)[],
): SeedProduct {
  const id = productId(n);
  return {
    id,
    scenario,
    reviews: feedback.map((fitFeedback, i) => ({
      id: reviewId(n, i + 1),
      productId: id,
      fitFeedback,
    })),
  };
}

export const DEMO_PRODUCTS: SeedProduct[] = [
  demoProduct(1, 'Zero reviews', []),
  demoProduct(2, 'Multiple reviews, all categories + null, clear winner', [
    TRUE_TO_SIZE,
    TRUE_TO_SIZE,
    TRUE_TO_SIZE,
    RUNS_SMALL,
    RUNS_LARGE,
    null,
  ]),
  demoProduct(3, 'Partial feedback (one category + null)', [
    RUNS_SMALL,
    RUNS_SMALL,
    null,
    null,
  ]),
  demoProduct(4, 'Reviews exist but no fit feedback (all null)', [null, null]),
  demoProduct(5, 'Two-category tie (RUNS_SMALL = RUNS_LARGE)', [
    RUNS_SMALL,
    RUNS_SMALL,
    RUNS_LARGE,
    RUNS_LARGE,
    TRUE_TO_SIZE,
  ]),
  demoProduct(6, 'Three-category tie', [RUNS_SMALL, TRUE_TO_SIZE, RUNS_LARGE]),
];

type ExistingReview = {
  id: string;
  productId: string;
  fitFeedback: FitFeedback | null;
};

type ProductConflict = {
  productId: string;
  unexpected: number;
  mismatched: number;
  reviewIds: string[];
};

// Membandingkan review yang sudah ada di database dengan rencana seed.
// - unexpected: review pada product demo dengan ID yang tidak direncanakan.
// - mismatched: review dengan ID demo tetapi productId/fitFeedback berbeda
//   (dikelompokkan ke product demo yang skenarionya akan rusak).
// Review demo yang sudah ada dan isinya sama bukan konflik.
export function findReviewConflicts(
  existing: ExistingReview[],
  plan: SeedProduct[],
): ProductConflict[] {
  const plannedReviews = plan.flatMap((p) => p.reviews);
  const planned = new Map(plannedReviews.map((r) => [r.id, r]));
  const byProduct = new Map<string, ProductConflict>();

  const record = (
    productId: string,
    kind: 'unexpected' | 'mismatched',
    reviewId: string,
  ): void => {
    const entry = byProduct.get(productId) ?? {
      productId,
      unexpected: 0,
      mismatched: 0,
      reviewIds: [],
    };
    entry[kind] += 1;
    entry.reviewIds.push(reviewId);
    byProduct.set(productId, entry);
  };

  for (const review of existing) {
    const expected = planned.get(review.id);
    if (!expected) {
      record(review.productId, 'unexpected', review.id);
    } else if (
      expected.productId !== review.productId ||
      expected.fitFeedback !== review.fitFeedback
    ) {
      record(expected.productId, 'mismatched', review.id);
    }
  }

  return [...byProduct.values()];
}

// Menyembunyikan connection string jika muncul di pesan error.
function redact(message: string): string {
  return message.replace(/postgres(ql)?:\/\/\S+/gi, 'postgresql://<redacted>');
}

async function main(): Promise<void> {
  const apply = process.argv.includes('--apply');
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL is not set (checked environment and .env).');
  }

  const products = DEMO_PRODUCTS.map((p) => ({ id: p.id }));
  const reviews = DEMO_PRODUCTS.flatMap((p) => p.reviews);

  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
  });

  try {
    // ---- Read-only checks ----
    const [productTotal, reviewTotal] = await Promise.all([
      prisma.product.count(),
      prisma.review.count(),
    ]);
    const existingProducts = await prisma.product.findMany({
      where: { id: { in: products.map((p) => p.id) } },
      select: { id: true },
    });
    // Semua review yang sudah ada pada 6 product demo, ditambah review
    // dengan ID demo di product mana pun (read-only).
    const existingReviews = await prisma.review.findMany({
      where: {
        OR: [
          { productId: { in: products.map((p) => p.id) } },
          { id: { in: reviews.map((r) => r.id) } },
        ],
      },
      select: { id: true, productId: true, fitFeedback: true },
    });

    console.log('Connection OK (read-only queries succeeded).');
    console.log(`Current rows: Product=${productTotal}, Review=${reviewTotal}`);

    // Jika data yang ada tidak sesuai skenario demo, hentikan tanpa menulis.
    const conflicts = findReviewConflicts(existingReviews, DEMO_PRODUCTS);
    if (conflicts.length > 0) {
      console.error(
        `\nAborting: ${conflicts.length} demo product(s) have existing reviews ` +
          'that do not match the seed plan. Nothing was written.',
      );
      for (const c of conflicts) {
        console.error(
          `  ${c.productId}: unexpected=${c.unexpected}, ` +
            `mismatched=${c.mismatched} -> ${c.reviewIds.join(', ')}`,
        );
      }
      process.exitCode = 1;
      return;
    }

    const existingProductIds = new Set(existingProducts.map((p) => p.id));
    const existingReviewIds = new Set(existingReviews.map((r) => r.id));

    console.log('\nDemo seed plan:');
    for (const p of DEMO_PRODUCTS) {
      const status = existingProductIds.has(p.id) ? 'exists' : 'new';
      const newReviews = p.reviews.filter(
        (r) => !existingReviewIds.has(r.id),
      ).length;
      const feedback =
        p.reviews.map((r) => r.fitFeedback ?? 'null').join(', ') || '-';
      console.log(
        `  ${p.id} [${status}] ${p.scenario}\n` +
          `    reviews: ${p.reviews.length} (new: ${newReviews}) -> ${feedback}`,
      );
    }
    console.log(
      `\nTo insert: ${products.length - existingProducts.length} product(s), ` +
        `${reviews.length - existingReviews.length} review(s).`,
    );

    if (!apply) {
      console.log(
        '\nDRY RUN: nothing was written. Re-run with --apply to insert.',
      );
      return;
    }

    // ---- Write (only with --apply) ----
    const [productResult, reviewResult] = await prisma.$transaction([
      prisma.product.createMany({ data: products, skipDuplicates: true }),
      prisma.review.createMany({ data: reviews, skipDuplicates: true }),
    ]);
    console.log(
      `\nInserted: ${productResult.count} product(s), ${reviewResult.count} review(s).`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Seed failed: ${redact(message)}`);
  // P2021 = tabel tidak ada: migration belum diterapkan ke database ini.
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? error.code
      : undefined;
  if (code === 'P2021') {
    console.error(
      'Hint: the database tables are missing. Apply the Prisma migrations ' +
        'first (see docs/database.md).',
    );
  }
  process.exitCode = 1;
});
