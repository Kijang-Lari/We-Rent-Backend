import { Module } from '@nestjs/common';
import { ReviewsRepository } from './reviews.repository';
import { ReviewsService } from './reviews.service';
import { ReviewsController } from './reviews.controller';
import { ReviewEventsService } from './review-events.service';

@Module({
  providers: [ReviewsRepository, ReviewsService, ReviewEventsService],
  controllers: [ReviewsController],
  exports: [ReviewEventsService],
})
export class ReviewsModule {}
