
// Mengganti ReviewsRepository asli dengan mock agar unit test
// tidak perlu mengakses Prisma atau database.
jest.mock('./reviews.repository', () => ({
  ReviewsRepository: jest.fn(),
}));

import { ReviewsService } from './reviews.service';
import type { ReviewsRepository } from './reviews.repository';

describe('ReviewsService', () => {
  let reviewsService: ReviewsService;

  // Mock repository untuk mengontrol hasil penghitungan review
  // tanpa harus mengambil data langsung dari database.
  const reviewsRepositoryMock = {
    countByProductId: jest.fn(),
  };

  // Menyiapkan instance service baru sebelum setiap test dijalankan.
  beforeEach(() => {
    // Membersihkan riwayat pemanggilan mock dari test sebelumnya.
    jest.clearAllMocks();

    // Menggunakan mock repository sebagai dependency ReviewsService.
    reviewsService = new ReviewsService(
      reviewsRepositoryMock as unknown as ReviewsRepository,
    );
  });

  describe('getReviewCount', () => {
    // Memastikan service mengembalikan jumlah review
    // sesuai hasil yang diberikan oleh repository.
    it('should return the total review count for a product', async () => {
      reviewsRepositoryMock.countByProductId.mockResolvedValue(5);

      const result = await reviewsService.getReviewCount('product-001');

      expect(result).toBe(5);
      expect(reviewsRepositoryMock.countByProductId)
        .toHaveBeenCalledWith('product-001');
    });

    // Memastikan produk tanpa review mengembalikan nilai 0.
    it('should return zero when a product has no reviews', async () => {
      reviewsRepositoryMock.countByProductId.mockResolvedValue(0);

      const result = await reviewsService.getReviewCount('product-002');

      expect(result).toBe(0);
    });
  });
});