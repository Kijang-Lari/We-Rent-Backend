import { Injectable, NotFoundException } from '@nestjs/common';
import { ReviewsRepository } from './reviews.repository';
import { ReviewSummaryResponseDto } from './dto/review-summary-response.dto';
import { calculateFitSummary } from './fit-summary';
import { ReviewEventsService } from './review-events.service';
import type { FitFeedback } from '../../generated/prisma/enums';
import type { Review } from '../../generated/prisma/client';

@Injectable()
export class ReviewsService {
  constructor(
    private readonly reviewsRepository: ReviewsRepository,
    private readonly reviewEventsService: ReviewEventsService,
  ) {}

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

  async createReview(
    productId: string,
    fitFeedback: FitFeedback | null,
  ): Promise<Review> {
    const product = await this.reviewsRepository.findProductById(productId);
    if (!product) {
      throw new NotFoundException(`Product ${productId} was not found`);
    }

    const review = await this.reviewsRepository.createReview(
      productId,
      fitFeedback,
    );
    this.reviewEventsService.publish(productId);
    return review;
  }

  async updateReview(
    productId: string,
    reviewId: string,
    fitFeedback: FitFeedback | null,
  ): Promise<Review> {
    const existingReview =
      await this.reviewsRepository.findReviewByIdAndProductId(
        reviewId,
        productId,
      );
    if (!existingReview) {
      throw new NotFoundException(
        `Review ${reviewId} was not found for product ${productId}`,
      );
    }

    if (existingReview.fitFeedback === fitFeedback) {
      return existingReview;
    }

    const review = await this.reviewsRepository.updateReview(
      reviewId,
      fitFeedback,
    );
    this.reviewEventsService.publish(productId);
    return review;
  }
}
