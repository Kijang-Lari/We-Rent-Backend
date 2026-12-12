import type { FitFeedback } from '../../generated/prisma/enums';
import { OverallFit } from './dto/review-summary-response.dto';
import { allocatePercentages, calculateFitSummary } from './fit-summary';

const S = 'RUNS_SMALL';
const T = 'TRUE_TO_SIZE';
const L = 'RUNS_LARGE';

// Membuat daftar feedback: s x RUNS_SMALL, t x TRUE_TO_SIZE, l x RUNS_LARGE,
// n x null.
function feedback(s: number, t: number, l: number, n = 0) {
  return [
    ...Array<FitFeedback>(s).fill(S),
    ...Array<FitFeedback>(t).fill(T),
    ...Array<FitFeedback>(l).fill(L),
    ...Array<null>(n).fill(null),
  ];
}

// Total persentase dalam satuan 0,01% (bilangan bulat, bebas galat float).
function totalUnits(p: Record<FitFeedback, number>) {
  return [p.RUNS_SMALL, p.TRUE_TO_SIZE, p.RUNS_LARGE].reduce(
    (sum, value) => sum + Math.round(value * 100),
    0,
  );
}

function hasAtMostTwoDecimals(value: number) {
  return Math.abs(value * 100 - Math.round(value * 100)) < 1e-9;
}

describe('calculateFitSummary', () => {
  // Enam produk demo (all-products-reviews.seed.json), dengan kontrak yang
  // disepakati: { count, percentage } dan persentase dua desimal.
  it.each([
    {
      product: '1 Lilac (RUNS_SMALL)',
      input: feedback(3, 1, 1, 1),
      totalResponses: 5,
      overallFit: OverallFit.RUNS_SMALL,
      distribution: {
        RUNS_SMALL: { count: 3, percentage: 60 },
        TRUE_TO_SIZE: { count: 1, percentage: 20 },
        RUNS_LARGE: { count: 1, percentage: 20 },
      },
    },
    {
      product: '2 Blush Pink (TRUE_TO_SIZE)',
      input: feedback(1, 3, 1, 1),
      totalResponses: 5,
      overallFit: OverallFit.TRUE_TO_SIZE,
      distribution: {
        RUNS_SMALL: { count: 1, percentage: 20 },
        TRUE_TO_SIZE: { count: 3, percentage: 60 },
        RUNS_LARGE: { count: 1, percentage: 20 },
      },
    },
    {
      product: '3 Maroon (TRUE_TO_SIZE, non-even split)',
      input: feedback(1, 4, 1, 1),
      totalResponses: 6,
      overallFit: OverallFit.TRUE_TO_SIZE,
      distribution: {
        RUNS_SMALL: { count: 1, percentage: 16.67 },
        TRUE_TO_SIZE: { count: 4, percentage: 66.67 },
        RUNS_LARGE: { count: 1, percentage: 16.66 },
      },
    },
    {
      product: '4 Sky Blue (RUNS_LARGE)',
      input: feedback(1, 1, 3, 1),
      totalResponses: 5,
      overallFit: OverallFit.RUNS_LARGE,
      distribution: {
        RUNS_SMALL: { count: 1, percentage: 20 },
        TRUE_TO_SIZE: { count: 1, percentage: 20 },
        RUNS_LARGE: { count: 3, percentage: 60 },
      },
    },
    {
      product: '5 Navy (two-way tie -> MIXED)',
      input: feedback(2, 2, 1, 1),
      totalResponses: 5,
      overallFit: OverallFit.MIXED,
      distribution: {
        RUNS_SMALL: { count: 2, percentage: 40 },
        TRUE_TO_SIZE: { count: 2, percentage: 40 },
        RUNS_LARGE: { count: 1, percentage: 20 },
      },
    },
    {
      product: '6 White (no fit feedback)',
      input: feedback(0, 0, 0, 3),
      totalResponses: 0,
      overallFit: null,
      distribution: {
        RUNS_SMALL: { count: 0, percentage: 0 },
        TRUE_TO_SIZE: { count: 0, percentage: 0 },
        RUNS_LARGE: { count: 0, percentage: 0 },
      },
    },
  ])(
    'demo product $product',
    ({ input, totalResponses, overallFit, distribution }) => {
      expect(calculateFitSummary(input)).toEqual({
        totalResponses,
        overallFit,
        distribution,
      });
    },
  );

  it('returns zeros and overallFit null when there are no reviews', () => {
    expect(calculateFitSummary([])).toEqual({
      totalResponses: 0,
      overallFit: null,
      distribution: {
        RUNS_SMALL: { count: 0, percentage: 0 },
        TRUE_TO_SIZE: { count: 0, percentage: 0 },
        RUNS_LARGE: { count: 0, percentage: 0 },
      },
    });
  });

  it('handles a single response', () => {
    const result = calculateFitSummary([L]);

    expect(result.totalResponses).toBe(1);
    expect(result.overallFit).toBe(OverallFit.RUNS_LARGE);
    expect(result.distribution.RUNS_LARGE).toEqual({
      count: 1,
      percentage: 100,
    });
    expect(result.distribution.RUNS_SMALL.percentage).toBe(0);
    expect(result.distribution.TRUE_TO_SIZE.percentage).toBe(0);
  });

  it.each([
    ['RUNS_SMALL = RUNS_LARGE', feedback(2, 1, 2)],
    ['TRUE_TO_SIZE = RUNS_LARGE', feedback(0, 1, 1)],
    ['RUNS_SMALL = TRUE_TO_SIZE', feedback(3, 3, 0)],
  ])('returns MIXED for a two-way tie (%s)', (_name, input) => {
    expect(calculateFitSummary(input).overallFit).toBe(OverallFit.MIXED);
  });

  it.each([
    ['1/1/1', feedback(1, 1, 1)],
    ['2/2/2', feedback(2, 2, 2)],
  ])('returns MIXED for a three-way tie (%s)', (_name, input) => {
    const result = calculateFitSummary(input);

    expect(result.overallFit).toBe(OverallFit.MIXED);
    expect(result.distribution.RUNS_SMALL.percentage).toBe(33.34);
    expect(result.distribution.TRUE_TO_SIZE.percentage).toBe(33.33);
    expect(result.distribution.RUNS_LARGE.percentage).toBe(33.33);
  });

  it('excludes null feedback from totalResponses and the distribution', () => {
    const withNulls = calculateFitSummary(feedback(1, 4, 1, 5));
    const withoutNulls = calculateFitSummary(feedback(1, 4, 1));

    expect(withNulls).toEqual(withoutNulls);
    expect(withNulls.totalResponses).toBe(6);
  });

  it('returns overallFit null when every review has null feedback', () => {
    const result = calculateFitSummary([null, null]);

    expect(result.totalResponses).toBe(0);
    expect(result.overallFit).toBeNull();
  });

  it('does not depend on the order of the reviews', () => {
    const ordered = calculateFitSummary([S, T, T, T, T, L]);
    const shuffled = calculateFitSummary([T, L, T, null, S, T, T]);

    expect(shuffled).toEqual(ordered);
  });
});

describe('allocatePercentages', () => {
  it('gives Product 3 (1/4/1) 16.67 / 66.67 / 16.66', () => {
    expect(
      allocatePercentages({ RUNS_SMALL: 1, TRUE_TO_SIZE: 4, RUNS_LARGE: 1 }, 6),
    ).toEqual({ RUNS_SMALL: 16.67, TRUE_TO_SIZE: 66.67, RUNS_LARGE: 16.66 });
  });

  it('gives the extra 0.01 to the largest remainder first', () => {
    // 2/7 = 28.571..., 3/7 = 42.857...: TRUE_TO_SIZE has the largest remainder.
    expect(
      allocatePercentages({ RUNS_SMALL: 2, TRUE_TO_SIZE: 3, RUNS_LARGE: 2 }, 7),
    ).toEqual({ RUNS_SMALL: 28.57, TRUE_TO_SIZE: 42.86, RUNS_LARGE: 28.57 });
  });

  it('breaks equal remainders in the order RUNS_SMALL, TRUE_TO_SIZE, RUNS_LARGE', () => {
    // 1/6, 1/6 and 4/6 all have the same remainder; two 0.01 units are left.
    expect(
      allocatePercentages({ RUNS_SMALL: 1, TRUE_TO_SIZE: 1, RUNS_LARGE: 4 }, 6),
    ).toEqual({ RUNS_SMALL: 16.67, TRUE_TO_SIZE: 16.67, RUNS_LARGE: 66.66 });
    expect(
      allocatePercentages({ RUNS_SMALL: 1, TRUE_TO_SIZE: 1, RUNS_LARGE: 1 }, 3),
    ).toEqual({ RUNS_SMALL: 33.34, TRUE_TO_SIZE: 33.33, RUNS_LARGE: 33.33 });
  });

  it('returns the same result on every call', () => {
    const counts = { RUNS_SMALL: 1, TRUE_TO_SIZE: 4, RUNS_LARGE: 1 };
    const first = allocatePercentages(counts, 6);

    for (let i = 0; i < 5; i += 1) {
      expect(allocatePercentages(counts, 6)).toEqual(first);
    }
  });

  it('always totals exactly 100.00 with at most two decimals (all counts 0-15)', () => {
    for (let s = 0; s <= 15; s += 1) {
      for (let t = 0; t <= 15; t += 1) {
        for (let l = 0; l <= 15; l += 1) {
          const total = s + t + l;
          if (total === 0) continue;
          const counts = { RUNS_SMALL: s, TRUE_TO_SIZE: t, RUNS_LARGE: l };
          const result = allocatePercentages(counts, total);

          expect(totalUnits(result)).toBe(10_000);
          for (const category of [S, T, L] as const) {
            const value = result[category];
            const exact = (counts[category] / total) * 100;
            expect(hasAtMostTwoDecimals(value)).toBe(true);
            // Never more than 0.01 away from the exact share.
            expect(Math.abs(value - exact) < 0.01 + 1e-9).toBe(true);
            if (counts[category] === 0) expect(value).toBe(0);
          }
        }
      }
    }
  });
});
