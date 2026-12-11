import { Controller } from '@nestjs/common';
import { ReviewsService } from './reviews.service';

@Controller('products')
export class ReviewsController {
    constructor(private readonly reviewsService: ReviewsService) {}
}