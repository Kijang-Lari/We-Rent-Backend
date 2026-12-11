import { Injectable, NotFoundException } from '@nestjs/common';
import { ReviewsRepository } from './reviews.repository';
import {
  FitDistributionDto,
  FitSummaryDto,
  ReviewSummaryResponseDto,
  OverallFit,
} from './dto/review-summary-response.dto';
import type { Product } from '../../generated/prisma/client';

@Injectable()
export class ReviewsService {
  constructor(private readonly reviewsRepository: ReviewsRepository) {}

  //method untuk menemukan product Id
  async findOne(productId: string): Promise<ReviewSummaryResponseDto> {
    const isProductExist = await this.reviewsRepository.findProductById(productId);
    if (!isProductExist) {
      throw new NotFoundException(`Product ${productId} was not found`);
    }

    const reviewCount = await this.getReviewCount(productId);

    const fitSummary: FitSummaryDto = {
      totalResponses: 0,
      overallFit: null,
      distribution: {
        RUNS_SMALL: 0,
        TRUE_TO_SIZE: 0,
        RUNS_LARGE: 0,
      }

    };

    return {
      reviewCount, fitSummary
    };
  }

  // Mengambil total jumlah review berdasarkan productID
  // Proses pengambilan data diserahkan ke ReviewsRepository
 async getReviewCount(productId: string): Promise<number> {
  const count = await this.reviewsRepository.countByProductId(productId);

  return count;
}}
