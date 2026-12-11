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

//   async findOne(productId: string): Promise<ReviewSummaryResponseDto> {

//   }
 
}
