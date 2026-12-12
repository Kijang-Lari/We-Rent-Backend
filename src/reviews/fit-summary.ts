import type { FitFeedback } from '../../generated/prisma/enums';
import { OverallFit } from './dto/review-summary-response.dto';

// Mendefinisikan struktur hasil perhitungan untuk setiap kategori fitting.
type FitDistributionItem = {
  count: number;
  percentage: number;
};

// Mendefinisikan struktur lengkap hasil fitting aggregation.
type FitSummaryResult = {
  totalResponses: number;
  overallFit: OverallFit | null;
  distribution: {
    RUNS_SMALL: FitDistributionItem;
    TRUE_TO_SIZE: FitDistributionItem;
    RUNS_LARGE: FitDistributionItem;
  };
};

// Menghitung jumlah feedback untuk setiap kategori fitting.
export function calculateFitSummary(
  feedbacks: FitFeedback[],
): FitSummaryResult {
  // Menyimpan jumlah feedback untuk masing-masing kategori.
  const counts = {
    RUNS_SMALL: 0,
    TRUE_TO_SIZE: 0,
    RUNS_LARGE: 0,
  };

  // Menghitung jumlah feedback berdasarkan kategorinya.
  for (const feedback of feedbacks) {
    if (feedback === 'RUNS_SMALL') {
      counts.RUNS_SMALL += 1;
    } else if (feedback === 'TRUE_TO_SIZE') {
      counts.TRUE_TO_SIZE += 1;
    } else if (feedback === 'RUNS_LARGE') {
      counts.RUNS_LARGE += 1;
    }
  }

  const totalResponses = feedbacks.length;

  // Menghitung persentase setiap kategori dengan menangani kondisi data kosong.
  const distribution = {
    RUNS_SMALL: {
      count: counts.RUNS_SMALL,
      percentage:
        totalResponses === 0
          ? 0
          : Math.round((counts.RUNS_SMALL / totalResponses) * 100),
    },
    TRUE_TO_SIZE: {
      count: counts.TRUE_TO_SIZE,
      percentage:
        totalResponses === 0
          ? 0
          : Math.round((counts.TRUE_TO_SIZE / totalResponses) * 100),
    },
    RUNS_LARGE: {
      count: counts.RUNS_LARGE,
      percentage:
        totalResponses === 0
          ? 0
          : Math.round((counts.RUNS_LARGE / totalResponses) * 100),
    },
  };

  // Mencari jumlah feedback tertinggi dari ketiga kategori.
  const highestCount = Math.max(
    counts.RUNS_SMALL,
    counts.TRUE_TO_SIZE,
    counts.RUNS_LARGE,
  );

  // Mengumpulkan kategori yang memiliki jumlah feedback tertinggi.
  const highestCategories = (Object.keys(counts) as FitFeedback[]).filter(
    (category) => counts[category] === highestCount,
  );

  // Menentukan kategori fitting yang paling banyak dipilih.
  const overallFit: OverallFit | null =
    totalResponses === 0
      ? null
      : highestCategories.length > 1
        ? OverallFit.MIXED
        : highestCategories[0] === 'RUNS_SMALL'
        ? OverallFit.RUNS_SMALL
        : highestCategories[0] === 'TRUE_TO_SIZE'
        ? OverallFit.TRUE_TO_SIZE
        : OverallFit.RUNS_LARGE;

  return {
    totalResponses,
    overallFit,
    distribution,
  };
}
