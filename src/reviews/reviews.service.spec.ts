// Mengganti ReviewsRepository asli dengan mock agar unit test
// tidak perlu mengakses Prisma atau database.
jest.mock('./reviews.repository', () => ({
  ReviewsRepository: jest.fn(),
}));

import { NotFoundException } from '@nestjs/common';
import { ReviewsService } from './reviews.service';
import type { ReviewsRepository } from './reviews.repository';
import { ReviewEventsService } from './review-events.service';
import { OverallFit } from './dto/review-summary-response.dto';

const PRODUCT_ID = '00000000-0000-4000-a000-000000000003';

describe('ReviewsService', () => {
  let reviewsService: ReviewsService;

  // Mock repository untuk mengontrol hasil penghitungan review
  // tanpa harus mengambil data langsung dari database.
  const reviewsRepositoryMock = {
    findProductById: jest.fn(),
    countByProductId: jest.fn(),
    findFitFeedbackByProductId: jest.fn(),
  };

  // Menyiapkan instance service baru sebelum setiap test dijalankan.
  beforeEach(() => {
    // Membersihkan riwayat pemanggilan mock dari test sebelumnya.
    jest.clearAllMocks();

    // Menggunakan mock repository sebagai dependency ReviewsService.
    reviewsService = new ReviewsService(
      reviewsRepositoryMock as unknown as ReviewsRepository,
      { publish: jest.fn() } as unknown as ReviewEventsService,
    );
  });

  describe('getReviewCount', () => {
    // Memastikan service mengembalikan jumlah review
    // sesuai hasil yang diberikan oleh repository.
    it('should return the total review count for a product', async () => {
      reviewsRepositoryMock.countByProductId.mockResolvedValue(5);

      const result = await reviewsService.getReviewCount('product-001');

      expect(result).toBe(5);
      expect(reviewsRepositoryMock.countByProductId).toHaveBeenCalledWith(
        'product-001',
      );
    });

    // Memastikan produk tanpa review mengembalikan nilai 0.
    it('should return zero when a product has no reviews', async () => {
      reviewsRepositoryMock.countByProductId.mockResolvedValue(0);

      const result = await reviewsService.getReviewCount('product-002');

      expect(result).toBe(0);
    });
  });

  describe('findOne', () => {
    // Produk 3 (Maroon): 7 review, 1 tanpa fit feedback.
    // Repository hanya mengembalikan feedback yang tidak null.
    it('combines the review count with the fit summary', async () => {
      reviewsRepositoryMock.findProductById.mockResolvedValue({
        id: PRODUCT_ID,
      });
      reviewsRepositoryMock.countByProductId.mockResolvedValue(7);
      reviewsRepositoryMock.findFitFeedbackByProductId.mockResolvedValue([
        'RUNS_SMALL',
        'TRUE_TO_SIZE',
        'TRUE_TO_SIZE',
        'TRUE_TO_SIZE',
        'TRUE_TO_SIZE',
        'RUNS_LARGE',
      ]);

      const result = await reviewsService.findOne(PRODUCT_ID);

      expect(result).toEqual({
        productId: PRODUCT_ID,
        reviewCount: 7,
        fitSummary: {
          totalResponses: 6,
          overallFit: OverallFit.TRUE_TO_SIZE,
          distribution: {
            RUNS_SMALL: { count: 1, percentage: 16.67 },
            TRUE_TO_SIZE: { count: 4, percentage: 66.67 },
            RUNS_LARGE: { count: 1, percentage: 16.66 },
          },
        },
      });
      expect(reviewsRepositoryMock.countByProductId).toHaveBeenCalledWith(
        PRODUCT_ID,
      );
      expect(
        reviewsRepositoryMock.findFitFeedbackByProductId,
      ).toHaveBeenCalledWith(PRODUCT_ID);
    });

    // Produk 6 (White): 3 review, semuanya tanpa fit feedback.
    it('counts reviews without fit feedback in reviewCount only', async () => {
      reviewsRepositoryMock.findProductById.mockResolvedValue({
        id: PRODUCT_ID,
      });
      reviewsRepositoryMock.countByProductId.mockResolvedValue(3);
      reviewsRepositoryMock.findFitFeedbackByProductId.mockResolvedValue([]);

      const result = await reviewsService.findOne(PRODUCT_ID);

      expect(result.reviewCount).toBe(3);
      expect(result.fitSummary.totalResponses).toBe(0);
      expect(result.fitSummary.overallFit).toBeNull();
    });

    it('returns an empty summary for a product without reviews', async () => {
      reviewsRepositoryMock.findProductById.mockResolvedValue({
        id: PRODUCT_ID,
      });
      reviewsRepositoryMock.countByProductId.mockResolvedValue(0);
      reviewsRepositoryMock.findFitFeedbackByProductId.mockResolvedValue([]);

      await expect(reviewsService.findOne(PRODUCT_ID)).resolves.toEqual({
        productId: PRODUCT_ID,
        reviewCount: 0,
        fitSummary: {
          totalResponses: 0,
          overallFit: null,
          distribution: {
            RUNS_SMALL: { count: 0, percentage: 0 },
            TRUE_TO_SIZE: { count: 0, percentage: 0 },
            RUNS_LARGE: { count: 0, percentage: 0 },
          },
        },
      });
    });

    it('throws 404 for an unknown product without counting reviews', async () => {
      reviewsRepositoryMock.findProductById.mockResolvedValue(null);

      await expect(reviewsService.findOne(PRODUCT_ID)).rejects.toThrow(
        NotFoundException,
      );
      expect(reviewsRepositoryMock.countByProductId).not.toHaveBeenCalled();
      expect(
        reviewsRepositoryMock.findFitFeedbackByProductId,
      ).not.toHaveBeenCalled();
    });
  });
});
