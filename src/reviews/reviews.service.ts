import { Injectable } from '@nestjs/common';
import { ReviewsRepository } from './reviews.repository';

@Injectable()
export class ReviewsService {
    constructor(private readonly reviewsRepository: ReviewsRepository) {}

    // Mengambil total jumlah review berdasarkan productID
    // Proses pengambilan data diserahkan ke ReviewsRepository
    async getReviewCount(productId: string): Promise<number> {
        return this.reviewsRepository.countByProductId(productId);
    }
}