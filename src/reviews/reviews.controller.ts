import { ReviewsService } from './reviews.service';
import { Controller, Get, Param } from '@nestjs/common';

@Controller('products')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Get(':productId/review-summary')
  getReviewSummary(@Param('productId') productId: string) {
    return this.reviewsService.findOne(productId)
  }
}
