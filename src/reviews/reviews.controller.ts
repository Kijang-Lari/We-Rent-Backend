import { ReviewsService } from './reviews.service';
import { Controller, Get, Param, Sse } from '@nestjs/common';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { ReviewSummaryResponseDto } from './dto/review-summary-response.dto';
import { ReviewEventsService } from './review-events.service';
import { Observable } from 'rxjs';

@ApiTags('Reviews')
@Controller('products')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService, private readonly reviewEventService: ReviewEventsService) {}

  @Sse(':productId/review-summary/events')
  reviewSummaryEvents(
    @Param('productId') productId: string,
  ): Observable<MessageEvent> {
    return this.reviewEventService.subscribe(productId);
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
