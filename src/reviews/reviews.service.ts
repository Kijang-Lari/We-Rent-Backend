import { Injectable, NotFoundException } from '@nestjs/common';
import { ReviewsRepository } from './reviews.repository';
import {
  FitSummaryDto,
  ReviewSummaryResponseDto,
} from './dto/review-summary-response.dto';
import { calculateFitSummary } from './fit-summary';

@Injectable()
export class ReviewsService {
  constructor(private readonly reviewsRepository: ReviewsRepository) {}

  //method untuk menemukan product Id
  async findOne(productId: string): Promise<ReviewSummaryResponseDto> {
    const isProductExist =
      await this.reviewsRepository.findProductById(productId);
    if (!isProductExist) {
      throw new NotFoundException(`Product ${productId} was not found`);
    }

    const reviewCount = await this.getReviewCount(productId);

    // Mengambil seluruh feedback fitting yang tidak null.
    const fitFeedback =
      await this.reviewsRepository.findFitFeedbackByProductId(productId);
    // Menghitung distribusi fitting berdasarkan feedback yang tersedia.
    const calculatedFitSummary = calculateFitSummary(fitFeedback);

    const fitSummary: FitSummaryDto = {
      totalResponses: 0,
      overallFit: null,
      distribution: {
          RUNS_SMALL: {
            count: 2,
            percentage: 20
          },
          TRUE_TO_SIZE: {
            count: 7,
            percentage: 70
          },
          RUNS_LARGE: {
            count: 1,
            percentage: 10,
          }
      },
    };

    return {
      reviewCount,
      fitSummary,
    };
  }

  // Mengambil total jumlah review berdasarkan productID
  // Proses pengambilan data diserahkan ke ReviewsRepository
 async getReviewCount(productId: string): Promise<number> {
  const count = await this.reviewsRepository.countByProductId(productId);

  return count;
}}
