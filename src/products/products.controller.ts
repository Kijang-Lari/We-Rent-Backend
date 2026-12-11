import {
  BadRequestException,
  Controller,
  DefaultValuePipe,
  Get,
  Param,
  ParseIntPipe,
  ParseUUIDPipe,
  Query,
} from '@nestjs/common';
import {
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { ProductsService } from './products.service';
import {
  errorSchema,
  productDetailSchema,
  productListSchema,
} from './products.swagger';

// Endpoint publik dan read-only. GET /products/:productId/review-summary
// tetap ditangani ReviewsController.
@ApiTags('Products')
@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  @ApiOperation({
    summary: 'List products',
    description:
      'Public, no authentication. Returns one page of products, newest first. ' +
      'An Authorization header, if sent, is ignored.',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    type: Number,
    example: 1,
    description: 'Page number, starting at 1. Default: 1.',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    example: 20,
    description: 'Products per page, between 1 and 50. Default: 20.',
  })
  @ApiResponse({
    status: 200,
    description: 'One page of products with pagination metadata.',
    schema: productListSchema,
  })
  @ApiResponse({
    status: 400,
    description: 'page or limit is not an integer, or is out of range.',
    schema: errorSchema(
      400,
      'page must be at least 1 and limit between 1 and 50',
      'Bad Request',
    ),
  })
  findAll(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
  ) {
    if (page < 1 || limit < 1 || limit > 50) {
      throw new BadRequestException(
        'page must be at least 1 and limit between 1 and 50',
      );
    }
    return this.productsService.findAll(page, limit);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get product details',
    description:
      'Public, no authentication. Returns one product. ' +
      'An Authorization header, if sent, is ignored.',
  })
  @ApiParam({
    name: 'id',
    format: 'uuid',
    example: '00000000-0000-4000-a000-000000000002',
    description: 'Product ID (UUID).',
  })
  @ApiResponse({
    status: 200,
    description: 'The product.',
    schema: productDetailSchema,
  })
  @ApiResponse({
    status: 400,
    description: 'id is not a UUID.',
    schema: errorSchema(
      400,
      'Validation failed (uuid is expected)',
      'Bad Request',
    ),
  })
  @ApiResponse({
    status: 404,
    description: 'No product with this ID.',
    schema: errorSchema(
      404,
      'Product 00000000-0000-4000-a000-000000000099 was not found',
      'Not Found',
    ),
  })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.productsService.findOne(id);
  }
}
