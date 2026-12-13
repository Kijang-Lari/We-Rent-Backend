import { Injectable, NotFoundException } from '@nestjs/common';
import { ReviewsRepository } from './reviews.repository';
import { ReviewSummaryResponseDto } from './dto/review-summary-response.dto';
import { calculateFitSummary } from './fit-summary';

@Injectable()
export class ReviewsService {
  constructor(private readonly reviewsRepository: ReviewsRepository) {}

  // Ringkasan review sebuah produk: jumlah review dan ringkasan fitting.
  async findOne(productId: string): Promise<ReviewSummaryResponseDto> {
    const isProductExist =
      await this.reviewsRepository.findProductById(productId);
    if (!isProductExist) {
      throw new NotFoundException(`Product ${productId} was not found`);
    }

    // reviewCount menghitung semua review, termasuk yang fitFeedback-nya null.
    const reviewCount = await this.getReviewCount(productId);

    // Hanya feedback yang tidak null yang masuk ke perhitungan fitting.
    const fitFeedback =
      await this.reviewsRepository.findFitFeedbackByProductId(productId);

    return {
      productId,
      reviewCount,
      fitSummary: calculateFitSummary(fitFeedback),
    };
  }

  // Mengambil total jumlah review berdasarkan productId.
  // Proses pengambilan data diserahkan ke ReviewsRepository.
  async getReviewCount(productId: string): Promise<number> {
    return this.reviewsRepository.countByProductId(productId);
  }
}
