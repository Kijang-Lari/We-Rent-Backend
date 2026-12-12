/**
 * WeRent demo seed — data contoh untuk review summary dan detail product.
 *
 * Mode default = DRY RUN (read-only):
 *   - menghubungkan ke database dan menjalankan query baca saja
 *     (count + findMany), lalu menampilkan rencana insert.
 *   - berhenti jika product demo sudah punya review yang tidak sesuai
 *     rencana (ID lain, atau ID demo dengan data berbeda).
 *   - TIDAK menulis apa pun ke database.
 *
 * Mode --apply = menulis data demo dalam satu transaksi:
 *   - createMany + skipDuplicates (INSERT ... ON CONFLICT DO NOTHING).
 *   - detail product demo hanya diisi jika semua kolom detailnya masih
 *     kosong (UPDATE ... WHERE kolom IS NULL); data terisi tidak ditimpa.
 *   - tidak pernah DELETE.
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

type ProductDetails = {
  name: string;
  description: string;
  rentalPrice: number;
  rentalDurationDays: number;
  imageUrl: string | null;
};

// Koleksi demo untuk Product Detail Page (bukan katalog lengkap WeRent).
// Harga: rupiah untuk satu kali sewa selama rentalDurationDays hari.
// Rp300.000 / 4 hari mengikuti contoh di PRD; harga lain hanya nilai demo,
// bukan harga komersial yang disetujui. Gambar: Threads Atelier
// (@thethreadsatelier) di Unsplash, Unsplash License; sumber di
// docs/database.md.
export const DEMO_DETAILS: Record<string, ProductDetails> = {
  [productId(1)]: {
    name: 'Lilac Embroidered Maxi Dress',
    description:
      'Demo product. Long-sleeved lilac maxi dress with an embroidered neckline.',
    rentalPrice: 250000,
    rentalDurationDays: 4,
    imageUrl:
      'https://images.unsplash.com/photo-1755483503918-6b0fa0573a0e?fm=jpg&q=80&w=1200&auto=format&fit=crop',
  },
  [productId(2)]: {
    name: 'Blush Pink Ruffle Kaftan',
    description:
      'Demo product. Pink kaftan with an embellished yoke and ruffled edges.',
    rentalPrice: 300000,
    rentalDurationDays: 4,
    imageUrl:
      'https://images.unsplash.com/photo-1755483503819-697f5c6611ca?fm=jpg&q=80&w=1200&auto=format&fit=crop',
  },
  [productId(3)]: {
    name: 'Maroon Embroidered Maxi Dress',
    description:
      'Demo product. Long-sleeved maroon maxi dress with floral embroidery on the front.',
    rentalPrice: 325000,
    rentalDurationDays: 4,
    imageUrl:
      'https://images.unsplash.com/photo-1755483503991-41ea3f121968?fm=jpg&q=80&w=1200&auto=format&fit=crop',
  },
  [productId(4)]: {
    name: 'Sky Blue Embellished Maxi Dress',
    description:
      'Demo product. Long-sleeved light blue maxi dress with scattered embellishments.',
    rentalPrice: 275000,
    rentalDurationDays: 4,
    imageUrl:
      'https://images.unsplash.com/photo-1755483503889-e4a79e94a806?fm=jpg&q=80&w=1200&auto=format&fit=crop',
  },
  [productId(5)]: {
    name: 'Navy Cape Maxi Dress',
    description:
      'Demo product. Navy maxi dress with a sheer cape overlay and an embellished collar.',
    rentalPrice: 350000,
    rentalDurationDays: 4,
    imageUrl:
      'https://images.unsplash.com/photo-1755483503862-7320d7fa288b?fm=jpg&q=80&w=1200&auto=format&fit=crop',
  },
  [productId(6)]: {
    name: 'White Embroidered Maxi Dress',
    description:
      'Demo product. Long-sleeved white maxi dress with diagonal embroidered details.',
    rentalPrice: 250000,
    rentalDurationDays: 4,
    imageUrl:
      'https://images.unsplash.com/photo-1755483504083-e774c05cab68?fm=jpg&q=80&w=1200&auto=format&fit=crop',
  },
};

type ExistingDetails = {
  [K in keyof ProductDetails]: ProductDetails[K] | null;
};

// 'empty'    : semua kolom detail masih kosong -> boleh diisi.
// 'seeded'   : sama dengan rencana -> tidak ada yang ditulis.
// 'conflict' : sudah diubah -> seed berhenti tanpa menulis.
export function detailsState(
  existing: ExistingDetails,
  plan: ProductDetails,
): 'empty' | 'seeded' | 'conflict' {
  const keys = Object.keys(plan) as (keyof ProductDetails)[];
  if (keys.every((k) => existing[k] === null)) return 'empty';
  return keys.every((k) => existing[k] === plan[k]) ? 'seeded' : 'conflict';
}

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

  const products = DEMO_PRODUCTS.map((p) => ({
    id: p.id,
    ...DEMO_DETAILS[p.id],
  }));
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
      select: {
        id: true,
        name: true,
        description: true,
        rentalPrice: true,
        rentalDurationDays: true,
        imageUrl: true,
      },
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

    // Detail product demo yang sudah diubah tidak boleh ditimpa.
    const states = new Map(
      existingProducts.map((p) => [p.id, detailsState(p, DEMO_DETAILS[p.id])]),
    );
    const changed = [...states].filter(([, state]) => state === 'conflict');
    if (changed.length > 0) {
      console.error(
        `\nAborting: ${changed.length} demo product(s) have details that ` +
          'differ from the seed plan. Nothing was written.',
      );
      for (const [id] of changed) console.error(`  ${id}`);
      process.exitCode = 1;
      return;
    }
    const toFill = [...states]
      .filter(([, state]) => state === 'empty')
      .map(([id]) => id);

    const existingReviewIds = new Set(existingReviews.map((r) => r.id));

    console.log('\nDemo seed plan:');
    for (const p of DEMO_PRODUCTS) {
      const status = states.get(p.id) ?? 'new';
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
        `${reviews.length - existingReviews.length} review(s). ` +
        `To fill details: ${toFill.length} product(s).`,
    );

    if (!apply) {
      console.log(
        '\nDRY RUN: nothing was written. Re-run with --apply to write.',
      );
      return;
    }

    // ---- Write (only with --apply), all or nothing ----
    const result = await prisma.$transaction(async (tx) => {
      const productResult = await tx.product.createMany({
        data: products,
        skipDuplicates: true,
      });
      for (const id of toFill) {
        // Syarat NULL diulang di UPDATE agar data terisi tidak pernah ditimpa.
        const filled = await tx.product.updateMany({
          where: {
            id,
            name: null,
            description: null,
            rentalPrice: null,
            rentalDurationDays: null,
            imageUrl: null,
          },
          data: DEMO_DETAILS[id],
        });
        if (filled.count !== 1) {
          throw new Error(`Product ${id} changed while seeding; nothing written.`);
        }
      }
      const reviewResult = await tx.review.createMany({
        data: reviews,
        skipDuplicates: true,
      });
      return { productResult, reviewResult };
    });
    console.log(
      `\nInserted: ${result.productResult.count} product(s), ` +
        `${result.reviewResult.count} review(s). Filled: ${toFill.length} product(s).`,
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
