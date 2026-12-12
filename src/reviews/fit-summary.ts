import type { FitFeedback } from '../../generated/prisma/enums';
import { FitSummaryDto, OverallFit } from './dto/review-summary-response.dto';

// Urutan kategori yang tetap. Dipakai untuk output dan sebagai tie-breaker
// pembulatan, sehingga hasilnya selalu deterministik.
export const FIT_CATEGORIES = [
  'RUNS_SMALL',
  'TRUE_TO_SIZE',
  'RUNS_LARGE',
] as const satisfies readonly FitFeedback[];

// 100,00% dalam satuan 0,01% (basis point persen).
const TOTAL_UNITS = 10_000;

// Membagi 100,00% ke setiap kategori dengan presisi dua desimal
// (largest remainder / Hamilton method), sehingga total selalu tepat 100,00%.
//
// 1. Setiap kategori mendapat floor(count * 10000 / total) satuan 0,01%.
// 2. Sisa satuan (10000 - jumlah floor) dibagikan satu per satu ke kategori
//    dengan sisa pembagian terbesar.
// 3. Jika sisa pembagian sama, kategori yang lebih awal di FIT_CATEGORIES
//    (RUNS_SMALL, lalu TRUE_TO_SIZE, lalu RUNS_LARGE) didahulukan.
//
// Semua perhitungan memakai bilangan bulat, jadi tidak ada galat floating
// point. Kategori dengan count 0 selalu mendapat 0.
export function allocatePercentages(
  counts: Record<FitFeedback, number>,
  totalResponses: number,
): Record<FitFeedback, number> {
  if (totalResponses === 0) {
    return { RUNS_SMALL: 0, TRUE_TO_SIZE: 0, RUNS_LARGE: 0 };
  }

  const shares = FIT_CATEGORIES.map((category, order) => {
    const scaled = counts[category] * TOTAL_UNITS;
    return {
      category,
      order,
      units: Math.floor(scaled / totalResponses),
      remainder: scaled % totalResponses,
    };
  });

  let leftover =
    TOTAL_UNITS - shares.reduce((sum, share) => sum + share.units, 0);
  const byRemainder = [...shares].sort(
    (a, b) => b.remainder - a.remainder || a.order - b.order,
  );
  for (const share of byRemainder) {
    if (leftover === 0) break;
    share.units += 1;
    leftover -= 1;
  }

  const percentages = { RUNS_SMALL: 0, TRUE_TO_SIZE: 0, RUNS_LARGE: 0 };
  for (const share of shares) {
    percentages[share.category] = share.units / 100;
  }
  return percentages;
}

// Menghitung ringkasan fitting dari fit feedback review sebuah produk.
// - Feedback null diabaikan: tidak masuk totalResponses maupun distribusi.
// - overallFit: kategori dengan count tertinggi; jika lebih dari satu
//   kategori sama-sama tertinggi -> MIXED; tanpa respons -> null.
export function calculateFitSummary(
  feedbacks: ReadonlyArray<FitFeedback | null>,
): FitSummaryDto {
  const counts: Record<FitFeedback, number> = {
    RUNS_SMALL: 0,
    TRUE_TO_SIZE: 0,
    RUNS_LARGE: 0,
  };
  for (const feedback of feedbacks) {
    if (feedback !== null) {
      counts[feedback] += 1;
    }
  }

  const totalResponses = FIT_CATEGORIES.reduce(
    (sum, category) => sum + counts[category],
    0,
  );
  const percentages = allocatePercentages(counts, totalResponses);

  return {
    totalResponses,
    overallFit: determineOverallFit(counts, totalResponses),
    distribution: {
      RUNS_SMALL: {
        count: counts.RUNS_SMALL,
        percentage: percentages.RUNS_SMALL,
      },
      TRUE_TO_SIZE: {
        count: counts.TRUE_TO_SIZE,
        percentage: percentages.TRUE_TO_SIZE,
      },
      RUNS_LARGE: {
        count: counts.RUNS_LARGE,
        percentage: percentages.RUNS_LARGE,
      },
    },
  };
}

function determineOverallFit(
  counts: Record<FitFeedback, number>,
  totalResponses: number,
): OverallFit | null {
  if (totalResponses === 0) {
    return null;
  }
  const highest = Math.max(...FIT_CATEGORIES.map((c) => counts[c]));
  const leaders = FIT_CATEGORIES.filter((c) => counts[c] === highest);
  return leaders.length > 1 ? OverallFit.MIXED : OverallFit[leaders[0]];
}
