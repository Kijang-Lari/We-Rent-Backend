import { ReviewsService } from './reviews.service';
import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Sse,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import type { MessageEvent } from '@nestjs/common';
import {
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { ReviewSummaryResponseDto } from './dto/review-summary-response.dto';
import { ReviewEventsService } from './review-events.service';
import { Observable } from 'rxjs';
import { SetReviewFitFeedbackDto } from './dto/set-review-fit-feedback.dto';
import { ReviewResponseDto } from './dto/review-response.dto';

@ApiTags('Reviews')
@Controller('products')
export class ReviewsController {
  constructor(
    private readonly reviewsService: ReviewsService,
    private readonly reviewEventService: ReviewEventsService,
  ) {}

  @Sse(':productId/review-summary/events')
  reviewSummaryEvents(
    @Param('productId') productId: string,
  ): Observable<MessageEvent> {
    return this.reviewEventService.subscribe(productId);
  }

  @Post(':productId/reviews')
  @ApiOperation({
    summary: 'Create a review',
    description:
      'Creates a review with fit feedback and publishes a review-summary ' +
      'update event after the database write succeeds.',
  })
  @ApiParam({
    name: 'productId',
    format: 'uuid',
    description: 'Product ID.',
  })
  @ApiBody({ type: SetReviewFitFeedbackDto })
  @ApiResponse({
    status: 201,
    description: 'The created review.',
    type: ReviewResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Invalid product ID or body.' })
  @ApiResponse({ status: 404, description: 'No product with this ID.' })
  @UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
  createReview(
    @Param('productId', ParseUUIDPipe) productId: string,
    @Body() dto: SetReviewFitFeedbackDto,
  ) {
    return this.reviewsService.createReview(productId, dto.fitFeedback);
  }

  @Patch(':productId/reviews/:reviewId')
  @ApiOperation({
    summary: 'Update a review fit feedback',
    description:
      'Updates the fit feedback for a review belonging to the product. ' +
      'Publishes a review-summary update event only when the value changes.',
  })
  @ApiParam({
    name: 'productId',
    format: 'uuid',
    description: 'Product ID.',
  })
  @ApiParam({
    name: 'reviewId',
    format: 'uuid',
    description: 'Review ID.',
  })
  @ApiBody({ type: SetReviewFitFeedbackDto })
  @ApiResponse({
    status: 200,
    description: 'The updated review.',
    type: ReviewResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Invalid ID or body.' })
  @ApiResponse({
    status: 404,
    description: 'No review with this ID belongs to this product.',
  })
  @UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
  updateReview(
    @Param('productId', ParseUUIDPipe) productId: string,
    @Param('reviewId', ParseUUIDPipe) reviewId: string,
    @Body() dto: SetReviewFitFeedbackDto,
  ) {
    return this.reviewsService.updateReview(
      productId,
      reviewId,
      dto.fitFeedback,
    );
  }

  @Get(':productId/review-summary')
  @ApiOperation({
    summary: 'Get the review summary of a product',
    description:
      'Public, no authentication. reviewCount counts every review of the ' +
      'product. fitSummary covers only reviews with fit feedback: ' +
      'totalResponses, a count and a two-decimal percentage per fit option ' +
      '(percentages add up to exactly 100.00 when totalResponses > 0), and ' +
      'overallFit: the option with the highest count, MIXED on a tie, or ' +
      'null without fit feedback. See docs/api.md for the rounding rule.',
  })
  @ApiParam({
    name: 'productId',
    example: '00000000-0000-4000-a000-000000000002',
    description: 'Product ID.',
  })
  @ApiResponse({
    status: 200,
    description: 'Review summary of the product.',
    type: ReviewSummaryResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'No product with this ID.',
    schema: {
      type: 'object',
      properties: {
        statusCode: { type: 'integer', example: 404 },
        message: {
          type: 'string',
          example: 'Product 00000000-0000-4000-a000-000000000099 was not found',
        },
        error: { type: 'string', example: 'Not Found' },
      },
    },
  })
  getReviewSummary(@Param('productId') productId: string) {
    return this.reviewsService.findOne(productId);
  }
}
