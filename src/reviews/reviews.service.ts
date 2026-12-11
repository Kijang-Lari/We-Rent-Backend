import { Injectable } from '@nestjs/common';
import { ReviewsRepository } from './reviews.repository';
import {
  FitDistributionDto,
  FitSummaryDto,
  ReviewSummaryResponseDto,
  OverallFit,
} from './dto/review-summary-response.dto';

@Injectable()
export class ReviewsService {
    constructor(private readonly reviewsRepository: ReviewsRepository) {}

    // Mengambil total jumlah review berdasarkan productID
    // Proses pengambilan data diserahkan ke ReviewsRepository
    async getReviewCount(productId: string): Promise<number> {
        return this.reviewsRepository.countByProductId(productId);
    }
}
