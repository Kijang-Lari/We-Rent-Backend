import { ReviewsService } from './reviews.service';
import { Controller, Get, Param } from '@nestjs/common';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { ReviewSummaryResponseDto } from './dto/review-summary-response.dto';

@ApiTags('Reviews')
@Controller('products')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Get(':productId/review-summary')
  @ApiOperation({
    summary: 'Get the review summary of a product',
    description:
      'Public, no authentication. Returns the number of reviews for the ' +
      'product. fitSummary is currently a placeholder: totalResponses is 0, ' +
      'overallFit is null and every distribution value is 0.',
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
