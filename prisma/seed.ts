/**
 * WeRent fitting seed — 34 reviews / 6 products, matching Kak Anton's
 * fixture all-products-reviews.seed.json (expected API results:
 * all-products-summary.expected.json).
 * Only schema-supported fields are persisted (id, productId, fitFeedback,
 * createdAt); the fixture's rating/comment/reviewerName are omitted.
 * Reviews from the previous 20-review demo seed (IDs 00000000-0000-4000-bPPP-…)
 * cause a conflict in the normal seed. Replace them once with the opt-in
 * --reconcile-legacy mode (see below and docs/database.md).
 *
 * Mode default = DRY RUN (read-only):
 *   - menghubungkan ke database dan menjalankan query baca saja
 *     (count + findMany), lalu menampilkan rencana insert.
 *   - berhenti jika product demo sudah punya review yang tidak sesuai
 *     rencana (ID lain, atau ID demo dengan productId/fitFeedback/
 *     createdAt berbeda).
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
 * Rekonsiliasi legacy satu kali (terpisah dari seed normal):
 *   npm run seed -- --reconcile-legacy           -> dry run, read-only
 *   npm run seed -- --reconcile-legacy --apply   -> hapus 20 review legacy
 *     yang terverifikasi + insert 34 review, dalam satu transaksi
 *     (butuh persetujuan eksplisit). Berhenti tanpa menulis jika ada review
 *     lain, legacy yang berubah/tidak lengkap, atau detail product berubah.
 *
 * Semua ID demo memakai pola tetap agar mudah dikenali dan idempotent:
 *   Product : 00000000-0000-4000-a000-00000000000N
 *   Review  : ID tetap dari fixture all-products-reviews.seed.json
 *     - product 2       : 10000000-0000-4000-a000-00000000000R (R = 1–6)
 *     - product 1,3,4,5,6: 20000000-0000-4000-a000-000000000NRR
 *       (N = nomor product, RR = nomor review, mis. …000000000305)
 *   Pola product 2 berbeda karena berasal dari fixture; jangan diubah
 *   tanpa mengubah fixture-nya juga.
 */
import { existsSync } from "node:fs";
import { PrismaPg } from "@prisma/adapter-pg";
import { FitFeedback, Prisma, PrismaClient } from "../generated/prisma/client";

if (existsSync(".env")) {
  process.loadEnvFile(".env");
}

const { RUNS_SMALL, TRUE_TO_SIZE, RUNS_LARGE } = FitFeedback;

type SeedReview = {
  id: string;
  productId: string;
  fitFeedback: FitFeedback | null;
  createdAt: Date;
};

type SeedProduct = {
  id: string;
  scenario: string;
  reviews: SeedReview[];
};

const productId = (n: number): string =>
  `00000000-0000-4000-a000-${String(n).padStart(12, "0")}`;

export const DEMO_PRODUCTS: SeedProduct[] = [
  {
    id: "00000000-0000-4000-a000-000000000001",
    scenario: "Lilac Embroidered Maxi Dress / RUNS_SMALL",
    reviews: [
      {
        id: "20000000-0000-4000-a000-000000000101",
        productId: "00000000-0000-4000-a000-000000000001",
        fitFeedback: RUNS_SMALL,
        createdAt: new Date("2026-12-01T03:00:00.000Z"),
      },
      {
        id: "20000000-0000-4000-a000-000000000102",
        productId: "00000000-0000-4000-a000-000000000001",
        fitFeedback: RUNS_SMALL,
        createdAt: new Date("2026-12-02T03:00:00.000Z"),
      },
      {
        id: "20000000-0000-4000-a000-000000000103",
        productId: "00000000-0000-4000-a000-000000000001",
        fitFeedback: RUNS_SMALL,
        createdAt: new Date("2026-12-03T03:00:00.000Z"),
      },
      {
        id: "20000000-0000-4000-a000-000000000104",
        productId: "00000000-0000-4000-a000-000000000001",
        fitFeedback: TRUE_TO_SIZE,
        createdAt: new Date("2026-12-04T03:00:00.000Z"),
      },
      {
        id: "20000000-0000-4000-a000-000000000105",
        productId: "00000000-0000-4000-a000-000000000001",
        fitFeedback: RUNS_LARGE,
        createdAt: new Date("2026-12-05T03:00:00.000Z"),
      },
      {
        id: "20000000-0000-4000-a000-000000000106",
        productId: "00000000-0000-4000-a000-000000000001",
        fitFeedback: null,
        createdAt: new Date("2026-12-06T03:00:00.000Z"),
      },
    ],
  },
  {
    id: "00000000-0000-4000-a000-000000000002",
    scenario: "Blush Pink Ruffle Kaftan / TRUE_TO_SIZE",
    reviews: [
      {
        id: "10000000-0000-4000-a000-000000000001",
        productId: "00000000-0000-4000-a000-000000000002",
        fitFeedback: RUNS_SMALL,
        createdAt: new Date("2026-12-01T03:00:00.000Z"),
      },
      {
        id: "10000000-0000-4000-a000-000000000002",
        productId: "00000000-0000-4000-a000-000000000002",
        fitFeedback: TRUE_TO_SIZE,
        createdAt: new Date("2026-12-02T03:00:00.000Z"),
      },
      {
        id: "10000000-0000-4000-a000-000000000003",
        productId: "00000000-0000-4000-a000-000000000002",
        fitFeedback: TRUE_TO_SIZE,
        createdAt: new Date("2026-12-03T03:00:00.000Z"),
      },
      {
        id: "10000000-0000-4000-a000-000000000004",
        productId: "00000000-0000-4000-a000-000000000002",
        fitFeedback: TRUE_TO_SIZE,
        createdAt: new Date("2026-12-04T03:00:00.000Z"),
      },
      {
        id: "10000000-0000-4000-a000-000000000005",
        productId: "00000000-0000-4000-a000-000000000002",
        fitFeedback: RUNS_LARGE,
        createdAt: new Date("2026-12-05T03:00:00.000Z"),
      },
      {
        id: "10000000-0000-4000-a000-000000000006",
        productId: "00000000-0000-4000-a000-000000000002",
        fitFeedback: null,
        createdAt: new Date("2026-12-06T03:00:00.000Z"),
      },
    ],
  },
  {
    id: "00000000-0000-4000-a000-000000000003",
    scenario: "Maroon Embroidered Maxi Dress / TRUE_TO_SIZE",
    reviews: [
      {
        id: "20000000-0000-4000-a000-000000000301",
        productId: "00000000-0000-4000-a000-000000000003",
        fitFeedback: RUNS_SMALL,
        createdAt: new Date("2026-12-01T03:00:00.000Z"),
      },
      {
        id: "20000000-0000-4000-a000-000000000302",
        productId: "00000000-0000-4000-a000-000000000003",
        fitFeedback: TRUE_TO_SIZE,
        createdAt: new Date("2026-12-02T03:00:00.000Z"),
      },
      {
        id: "20000000-0000-4000-a000-000000000303",
        productId: "00000000-0000-4000-a000-000000000003",
        fitFeedback: TRUE_TO_SIZE,
        createdAt: new Date("2026-12-03T03:00:00.000Z"),
      },
      {
        id: "20000000-0000-4000-a000-000000000304",
        productId: "00000000-0000-4000-a000-000000000003",
        fitFeedback: TRUE_TO_SIZE,
        createdAt: new Date("2026-12-04T03:00:00.000Z"),
      },
      {
        id: "20000000-0000-4000-a000-000000000305",
        productId: "00000000-0000-4000-a000-000000000003",
        fitFeedback: TRUE_TO_SIZE,
        createdAt: new Date("2026-12-05T03:00:00.000Z"),
      },
      {
        id: "20000000-0000-4000-a000-000000000306",
        productId: "00000000-0000-4000-a000-000000000003",
        fitFeedback: RUNS_LARGE,
        createdAt: new Date("2026-12-06T03:00:00.000Z"),
      },
      {
        id: "20000000-0000-4000-a000-000000000307",
        productId: "00000000-0000-4000-a000-000000000003",
        fitFeedback: null,
        createdAt: new Date("2026-12-07T03:00:00.000Z"),
      },
    ],
  },
  {
    id: "00000000-0000-4000-a000-000000000004",
    scenario: "Sky Blue Embellished Maxi Dress / RUNS_LARGE",
    reviews: [
      {
        id: "20000000-0000-4000-a000-000000000401",
        productId: "00000000-0000-4000-a000-000000000004",
        fitFeedback: RUNS_SMALL,
        createdAt: new Date("2026-12-01T03:00:00.000Z"),
      },
      {
        id: "20000000-0000-4000-a000-000000000402",
        productId: "00000000-0000-4000-a000-000000000004",
        fitFeedback: TRUE_TO_SIZE,
        createdAt: new Date("2026-12-02T03:00:00.000Z"),
      },
      {
        id: "20000000-0000-4000-a000-000000000403",
        productId: "00000000-0000-4000-a000-000000000004",
        fitFeedback: RUNS_LARGE,
        createdAt: new Date("2026-12-03T03:00:00.000Z"),
      },
      {
        id: "20000000-0000-4000-a000-000000000404",
        productId: "00000000-0000-4000-a000-000000000004",
        fitFeedback: RUNS_LARGE,
        createdAt: new Date("2026-12-04T03:00:00.000Z"),
      },
      {
        id: "20000000-0000-4000-a000-000000000405",
        productId: "00000000-0000-4000-a000-000000000004",
        fitFeedback: RUNS_LARGE,
        createdAt: new Date("2026-12-05T03:00:00.000Z"),
      },
      {
        id: "20000000-0000-4000-a000-000000000406",
        productId: "00000000-0000-4000-a000-000000000004",
        fitFeedback: null,
        createdAt: new Date("2026-12-06T03:00:00.000Z"),
      },
    ],
  },
  {
    id: "00000000-0000-4000-a000-000000000005",
    scenario: "Navy Cape Maxi Dress / MIXED",
    reviews: [
      {
        id: "20000000-0000-4000-a000-000000000501",
        productId: "00000000-0000-4000-a000-000000000005",
        fitFeedback: RUNS_SMALL,
        createdAt: new Date("2026-12-01T03:00:00.000Z"),
      },
      {
        id: "20000000-0000-4000-a000-000000000502",
        productId: "00000000-0000-4000-a000-000000000005",
        fitFeedback: RUNS_SMALL,
        createdAt: new Date("2026-12-02T03:00:00.000Z"),
      },
      {
        id: "20000000-0000-4000-a000-000000000503",
        productId: "00000000-0000-4000-a000-000000000005",
        fitFeedback: TRUE_TO_SIZE,
        createdAt: new Date("2026-12-03T03:00:00.000Z"),
      },
      {
        id: "20000000-0000-4000-a000-000000000504",
        productId: "00000000-0000-4000-a000-000000000005",
        fitFeedback: TRUE_TO_SIZE,
        createdAt: new Date("2026-12-04T03:00:00.000Z"),
      },
      {
        id: "20000000-0000-4000-a000-000000000505",
        productId: "00000000-0000-4000-a000-000000000005",
        fitFeedback: RUNS_LARGE,
        createdAt: new Date("2026-12-05T03:00:00.000Z"),
      },
      {
        id: "20000000-0000-4000-a000-000000000506",
        productId: "00000000-0000-4000-a000-000000000005",
        fitFeedback: null,
        createdAt: new Date("2026-12-06T03:00:00.000Z"),
      },
    ],
  },
  {
    id: "00000000-0000-4000-a000-000000000006",
    scenario: "White Embroidered Maxi Dress / None",
    reviews: [
      {
        id: "20000000-0000-4000-a000-000000000601",
        productId: "00000000-0000-4000-a000-000000000006",
        fitFeedback: null,
        createdAt: new Date("2026-12-01T03:00:00.000Z"),
      },
      {
        id: "20000000-0000-4000-a000-000000000602",
        productId: "00000000-0000-4000-a000-000000000006",
        fitFeedback: null,
        createdAt: new Date("2026-12-02T03:00:00.000Z"),
      },
      {
        id: "20000000-0000-4000-a000-000000000603",
        productId: "00000000-0000-4000-a000-000000000006",
        fitFeedback: null,
        createdAt: new Date("2026-12-03T03:00:00.000Z"),
      },
    ],
  },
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
    name: "Lilac Embroidered Maxi Dress",
    description:
      "Demo product. Long-sleeved lilac maxi dress with an embroidered neckline.",
    rentalPrice: 250000,
    rentalDurationDays: 4,
    imageUrl:
      "https://images.unsplash.com/photo-1755483503918-6b0fa0573a0e?fm=jpg&q=80&w=1200&auto=format&fit=crop",
  },
  [productId(2)]: {
    name: "Blush Pink Ruffle Kaftan",
    description:
      "Demo product. Pink kaftan with an embellished yoke and ruffled edges.",
    rentalPrice: 300000,
    rentalDurationDays: 4,
    imageUrl:
      "https://images.unsplash.com/photo-1755483503819-697f5c6611ca?fm=jpg&q=80&w=1200&auto=format&fit=crop",
  },
  [productId(3)]: {
    name: "Maroon Embroidered Maxi Dress",
    description:
      "Demo product. Long-sleeved maroon maxi dress with floral embroidery on the front.",
    rentalPrice: 325000,
    rentalDurationDays: 4,
    imageUrl:
      "https://images.unsplash.com/photo-1755483503991-41ea3f121968?fm=jpg&q=80&w=1200&auto=format&fit=crop",
  },
  [productId(4)]: {
    name: "Sky Blue Embellished Maxi Dress",
    description:
      "Demo product. Long-sleeved light blue maxi dress with scattered embellishments.",
    rentalPrice: 275000,
    rentalDurationDays: 4,
    imageUrl:
      "https://images.unsplash.com/photo-1755483503889-e4a79e94a806?fm=jpg&q=80&w=1200&auto=format&fit=crop",
  },
  [productId(5)]: {
    name: "Navy Cape Maxi Dress",
    description:
      "Demo product. Navy maxi dress with a sheer cape overlay and an embellished collar.",
    rentalPrice: 350000,
    rentalDurationDays: 4,
    imageUrl:
      "https://images.unsplash.com/photo-1755483503862-7320d7fa288b?fm=jpg&q=80&w=1200&auto=format&fit=crop",
  },
  [productId(6)]: {
    name: "White Embroidered Maxi Dress",
    description:
      "Demo product. Long-sleeved white maxi dress with diagonal embroidered details.",
    rentalPrice: 250000,
    rentalDurationDays: 4,
    imageUrl:
      "https://images.unsplash.com/photo-1755483504083-e774c05cab68?fm=jpg&q=80&w=1200&auto=format&fit=crop",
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
): "empty" | "seeded" | "conflict" {
  const keys = Object.keys(plan) as (keyof ProductDetails)[];
  if (keys.every((k) => existing[k] === null)) return "empty";
  return keys.every((k) => existing[k] === plan[k]) ? "seeded" : "conflict";
}

type ExistingReview = {
  id: string;
  productId: string;
  fitFeedback: FitFeedback | null;
  createdAt: Date;
};

type ProductConflict = {
  productId: string;
  unexpected: number;
  mismatched: number;
  reviewIds: string[];
};

// Membandingkan review yang sudah ada di database dengan rencana seed.
// - unexpected: review pada product demo dengan ID yang tidak direncanakan.
// - mismatched: review dengan ID demo tetapi productId/fitFeedback/createdAt
//   berbeda (dikelompokkan ke product demo yang skenarionya akan rusak).
//   createdAt dibandingkan per milidetik (getTime), sesuai TIMESTAMP(3).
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
    kind: "unexpected" | "mismatched",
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
      record(review.productId, "unexpected", review.id);
    } else if (
      expected.productId !== review.productId ||
      expected.fitFeedback !== review.fitFeedback ||
      expected.createdAt.getTime() !== review.createdAt.getTime()
    ) {
      record(expected.productId, "mismatched", review.id);
    }
  }

  return [...byProduct.values()];
}

// ---- Rekonsiliasi legacy satu kali (opt-in: --reconcile-legacy) ----
// Seed demo sebelumnya (20 review) memakai ID review
// 00000000-0000-4000-bPPP-RRRRRRRRRRRR (PPP = product, R = urutan review) dan
// createdAt default now(), jadi createdAt-nya tidak bisa diverifikasi.
// Hanya review yang ID, productId DAN fitFeedback-nya persis sama dengan
// daftar di bawah yang boleh dihapus. Review lain tidak pernah dihapus.
const legacyReviewId = (product: number, review: number): string =>
  `00000000-0000-4000-b${String(product).padStart(3, "0")}-` +
  String(review).padStart(12, "0");

const LEGACY_FEEDBACK: [number, (FitFeedback | null)[]][] = [
  [2, [TRUE_TO_SIZE, TRUE_TO_SIZE, TRUE_TO_SIZE, RUNS_SMALL, RUNS_LARGE, null]],
  [3, [RUNS_SMALL, RUNS_SMALL, null, null]],
  [4, [null, null]],
  [5, [RUNS_SMALL, RUNS_SMALL, RUNS_LARGE, RUNS_LARGE, TRUE_TO_SIZE]],
  [6, [RUNS_SMALL, TRUE_TO_SIZE, RUNS_LARGE]],
];

type LegacyReview = Omit<ExistingReview, "createdAt">;

export const LEGACY_REVIEWS: LegacyReview[] = LEGACY_FEEDBACK.flatMap(
  ([n, feedback]) =>
    feedback.map((fitFeedback, i) => ({
      id: legacyReviewId(n, i + 1),
      productId: productId(n),
      fitFeedback,
    })),
);

// Mengelompokkan review yang sudah ada:
// - legacy terverifikasi (ID + productId + fitFeedback sama) -> dihapus
// - review demo baru dengan isi sama -> dibiarkan
// - selain itu -> blocker: rekonsiliasi berhenti tanpa menulis apa pun.
// Legacy harus ditemukan lengkap (20) atau tidak sama sekali.
export function planReconciliation(
  existing: ExistingReview[],
  plan: SeedProduct[],
  legacy: LegacyReview[],
): { toDelete: ExistingReview[]; blockers: string[] } {
  const legacyById = new Map(legacy.map((r) => [r.id, r]));
  const plannedIds = new Set(plan.flatMap((p) => p.reviews.map((r) => r.id)));
  const toDelete: ExistingReview[] = [];
  const kept: ExistingReview[] = [];
  const blockers: string[] = [];

  for (const review of existing) {
    const old = legacyById.get(review.id);
    if (old) {
      if (
        old.productId === review.productId &&
        old.fitFeedback === review.fitFeedback
      ) {
        toDelete.push(review);
      } else {
        blockers.push(
          `${review.id}: legacy ID but productId/fitFeedback differ ` +
            `(${review.productId}, ${review.fitFeedback ?? "null"})`,
        );
      }
    } else if (plannedIds.has(review.id)) {
      kept.push(review);
    } else {
      blockers.push(
        `${review.id}: not a legacy demo review and not in the seed plan ` +
          `(${review.productId})`,
      );
    }
  }
  for (const c of findReviewConflicts(kept, plan)) {
    blockers.push(`${c.reviewIds.join(", ")}: demo review ID with different data`);
  }
  if (toDelete.length > 0 && toDelete.length !== legacy.length) {
    blockers.push(
      `only ${toDelete.length} of ${legacy.length} legacy demo reviews found ` +
        "(expected all or none)",
    );
  }
  return { toDelete, blockers };
}

type ReconcileState = {
  productTotal: number;
  reviewTotal: number;
  toDelete: ExistingReview[];
  toInsert: SeedReview[];
  toFill: string[];
  expectedReviewTotal: number;
  blockers: string[];
};

// Hanya query baca. Dipakai untuk dry run dan diulang di dalam transaksi
// --apply, sehingga yang ditulis selalu berdasarkan data terbaru.
async function inspectForReconcile(
  db: Prisma.TransactionClient,
): Promise<ReconcileState> {
  const productIds = DEMO_PRODUCTS.map((p) => p.id);
  const planned = DEMO_PRODUCTS.flatMap((p) => p.reviews);
  const productTotal = await db.product.count();
  const reviewTotal = await db.review.count();
  const products = await db.product.findMany({
    where: { id: { in: productIds } },
    select: {
      id: true,
      name: true,
      description: true,
      rentalPrice: true,
      rentalDurationDays: true,
      imageUrl: true,
    },
  });
  const existing = await db.review.findMany({
    where: {
      OR: [
        { productId: { in: productIds } },
        { id: { in: planned.map((r) => r.id) } },
        { id: { in: LEGACY_REVIEWS.map((r) => r.id) } },
      ],
    },
    select: { id: true, productId: true, fitFeedback: true, createdAt: true },
    orderBy: { id: "asc" },
  });

  const { toDelete, blockers } = planReconciliation(
    existing,
    DEMO_PRODUCTS,
    LEGACY_REVIEWS,
  );
  if (products.length !== productIds.length) {
    blockers.push(
      `expected ${productIds.length} demo products, found ${products.length} ` +
        "(reconciliation never creates or deletes products)",
    );
  }
  const toFill: string[] = [];
  for (const p of products) {
    const state = detailsState(p, DEMO_DETAILS[p.id]);
    if (state === "conflict") {
      blockers.push(`${p.id}: product details differ from the seed plan`);
    } else if (state === "empty") {
      toFill.push(p.id);
    }
  }
  const existingIds = new Set(existing.map((r) => r.id));
  const toInsert = planned.filter((r) => !existingIds.has(r.id));

  return {
    productTotal,
    reviewTotal,
    toDelete,
    toInsert,
    toFill,
    expectedReviewTotal: reviewTotal - toDelete.length + toInsert.length,
    blockers,
  };
}

function printReconcilePlan(s: ReconcileState): void {
  const row = (r: { id: string; productId: string; fitFeedback: FitFeedback | null; createdAt: Date }) =>
    `${r.id}  ${r.productId}  ${(r.fitFeedback ?? "null").padEnd(12)}  ${r.createdAt.toISOString()}`;
  console.log(`Current rows: Product=${s.productTotal}, Review=${s.reviewTotal}`);
  console.log(`\nLegacy demo reviews to DELETE (${s.toDelete.length}):`);
  for (const r of s.toDelete) console.log(`  - ${row(r)}`);
  console.log(`\nSeed reviews to INSERT (${s.toInsert.length}):`);
  for (const r of s.toInsert) console.log(`  + ${row(r)}`);
  console.log(
    `\nProduct details to fill (all detail columns NULL): ${s.toFill.length}. ` +
      "Populated details are never overwritten.",
  );
  console.log(
    `Expected after: Product=${s.productTotal} (unchanged), ` +
      `Review=${s.expectedReviewTotal}.`,
  );
}

// Dicek di dalam transaksi setelah menulis; jika ada masalah -> rollback.
async function verifyReconciled(
  db: Prisma.TransactionClient,
  expected: ReconcileState,
): Promise<string[]> {
  const problems: string[] = [];
  const productIds = DEMO_PRODUCTS.map((p) => p.id);
  const productTotal = await db.product.count();
  const reviewTotal = await db.review.count();
  const reviews = await db.review.findMany({
    where: { productId: { in: productIds } },
    select: { id: true, productId: true, fitFeedback: true, createdAt: true },
  });
  const legacyLeft = await db.review.count({
    where: { id: { in: LEGACY_REVIEWS.map((r) => r.id) } },
  });
  const products = await db.product.findMany({
    where: { id: { in: productIds } },
    select: {
      id: true,
      name: true,
      description: true,
      rentalPrice: true,
      rentalDurationDays: true,
      imageUrl: true,
    },
  });
  const plannedCount = DEMO_PRODUCTS.flatMap((p) => p.reviews).length;

  if (productTotal !== expected.productTotal) {
    problems.push(`Product=${productTotal}, expected ${expected.productTotal}`);
  }
  if (reviewTotal !== expected.expectedReviewTotal) {
    problems.push(`Review=${reviewTotal}, expected ${expected.expectedReviewTotal}`);
  }
  if (reviews.length !== plannedCount) {
    problems.push(`demo product reviews=${reviews.length}, expected ${plannedCount}`);
  }
  if (findReviewConflicts(reviews, DEMO_PRODUCTS).length > 0) {
    problems.push("demo product reviews do not match the seed plan");
  }
  if (legacyLeft !== 0) problems.push(`${legacyLeft} legacy review(s) left`);
  for (const p of products) {
    if (detailsState(p, DEMO_DETAILS[p.id]) !== "seeded") {
      problems.push(`${p.id}: product details not as planned`);
    }
  }
  return problems;
}

async function reconcileLegacy(
  prisma: PrismaClient,
  apply: boolean,
): Promise<void> {
  console.log("Mode: --reconcile-legacy (one-time legacy demo review reconciliation)");

  if (!apply) {
    const state = await inspectForReconcile(prisma);
    console.log("Connection OK (read-only queries succeeded).");
    printReconcilePlan(state);
    if (state.blockers.length > 0) {
      console.error(
        `\nAborting: ${state.blockers.length} issue(s) found. Nothing was written.`,
      );
      for (const b of state.blockers) console.error(`  ${b}`);
      process.exitCode = 1;
      return;
    }
    if (state.toDelete.length === 0) {
      console.log("\nNo legacy demo reviews found: nothing to reconcile.");
      return;
    }
    console.log(
      "\nDRY RUN: nothing was written. Re-run with --reconcile-legacy --apply to write.",
    );
    return;
  }

  // ---- Write: satu transaksi Serializable, semua atau tidak sama sekali ----
  // Rencana disusun ulang di dalam transaksi. Setiap pemeriksaan yang gagal
  // melempar error -> PostgreSQL me-rollback seluruh transaksi.
  const result = await prisma.$transaction(
    async (tx) => {
      const state = await inspectForReconcile(tx);
      printReconcilePlan(state);
      if (state.blockers.length > 0) {
        throw new Error(
          `Reconciliation blocked; nothing written:\n  ${state.blockers.join("\n  ")}`,
        );
      }
      if (state.toDelete.length === 0) {
        throw new Error("No legacy demo reviews found; nothing written.");
      }

      // Hanya baris dengan ID + productId + fitFeedback legacy yang persis sama.
      const deleted = await tx.review.deleteMany({
        where: {
          OR: state.toDelete.map((r) => ({
            id: r.id,
            productId: r.productId,
            fitFeedback: r.fitFeedback,
          })),
        },
      });
      if (deleted.count !== state.toDelete.length) {
        throw new Error(
          `Deleted ${deleted.count}, expected ${state.toDelete.length}; rolled back.`,
        );
      }

      for (const id of state.toFill) {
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
          throw new Error(`Product ${id} changed while reconciling; rolled back.`);
        }
      }

      const inserted = await tx.review.createMany({
        data: state.toInsert,
        skipDuplicates: true,
      });
      if (inserted.count !== state.toInsert.length) {
        throw new Error(
          `Inserted ${inserted.count}, expected ${state.toInsert.length}; rolled back.`,
        );
      }

      const problems = await verifyReconciled(tx, state);
      if (problems.length > 0) {
        throw new Error(`Verification failed; rolled back: ${problems.join("; ")}`);
      }
      return {
        deleted: deleted.count,
        inserted: inserted.count,
        filled: state.toFill.length,
        reviewTotal: state.expectedReviewTotal,
      };
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      maxWait: 10_000,
      timeout: 30_000,
    },
  );
  console.log(
    `\nReconciled: deleted ${result.deleted} legacy review(s), inserted ` +
      `${result.inserted} review(s), filled ${result.filled} product(s). ` +
      `Review total now ${result.reviewTotal}. Verified against the seed plan.`,
  );
}

// Menyembunyikan connection string jika muncul di pesan error.
function redact(message: string): string {
  return message.replace(/postgres(ql)?:\/\/\S+/gi, "postgresql://<redacted>");
}

async function main(): Promise<void> {
  const apply = process.argv.includes("--apply");
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set (checked environment and .env).");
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
    // Mode rekonsiliasi satu kali: terpisah dari alur seed normal di bawah.
    if (process.argv.includes("--reconcile-legacy")) {
      await reconcileLegacy(prisma, apply);
      return;
    }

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
      select: { id: true, productId: true, fitFeedback: true, createdAt: true },
    });

    console.log("Connection OK (read-only queries succeeded).");
    console.log(`Current rows: Product=${productTotal}, Review=${reviewTotal}`);

    // Jika data yang ada tidak sesuai skenario demo, hentikan tanpa menulis.
    const conflicts = findReviewConflicts(existingReviews, DEMO_PRODUCTS);
    if (conflicts.length > 0) {
      console.error(
        `\nAborting: ${conflicts.length} demo product(s) have existing reviews ` +
          "that do not match the seed plan. Nothing was written.",
      );
      for (const c of conflicts) {
        console.error(
          `  ${c.productId}: unexpected=${c.unexpected}, ` +
            `mismatched=${c.mismatched} -> ${c.reviewIds.join(", ")}`,
        );
      }
      process.exitCode = 1;
      return;
    }

    // Detail product demo yang sudah diubah tidak boleh ditimpa.
    const states = new Map(
      existingProducts.map((p) => [p.id, detailsState(p, DEMO_DETAILS[p.id])]),
    );
    const changed = [...states].filter(([, state]) => state === "conflict");
    if (changed.length > 0) {
      console.error(
        `\nAborting: ${changed.length} demo product(s) have details that ` +
          "differ from the seed plan. Nothing was written.",
      );
      for (const [id] of changed) console.error(`  ${id}`);
      process.exitCode = 1;
      return;
    }
    const toFill = [...states]
      .filter(([, state]) => state === "empty")
      .map(([id]) => id);

    const existingReviewIds = new Set(existingReviews.map((r) => r.id));

    console.log("\nDemo seed plan:");
    for (const p of DEMO_PRODUCTS) {
      const status = states.get(p.id) ?? "new";
      const newReviews = p.reviews.filter(
        (r) => !existingReviewIds.has(r.id),
      ).length;
      const feedback =
        p.reviews.map((r) => r.fitFeedback ?? "null").join(", ") || "-";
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
        "\nDRY RUN: nothing was written. Re-run with --apply to write.",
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
          throw new Error(
            `Product ${id} changed while seeding; nothing written.`,
          );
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
    typeof error === "object" && error !== null && "code" in error
      ? error.code
      : undefined;
  if (code === "P2021") {
    console.error(
      "Hint: the database tables are missing. Apply the Prisma migrations " +
        "first (see docs/database.md).",
    );
  }
  process.exitCode = 1;
});
