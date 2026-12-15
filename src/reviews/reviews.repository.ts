import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { Product, Review } from '../../generated/prisma/client';
import type { FitFeedback } from '../../generated/prisma/enums';

@Injectable()
export class ReviewsRepository {
  constructor(private readonly prisma: PrismaService) {}
  //Menemukan apakah id porduct ada didatabase atau tidak
  async findProductById(productId: string): Promise<Product | null> {
    return this.prisma.product.findUnique({
      where: {
        id: productId,
      },
    });
  }

  async createReview(
    productId: string,
    fitFeedback: FitFeedback | null,
  ): Promise<Review> {
    return this.prisma.review.create({
      data: {
        productId,
        fitFeedback,
      },
    });
  }

  async findReviewByIdAndProductId(
    reviewId: string,
    productId: string,
  ): Promise<Review | null> {
    return this.prisma.review.findFirst({
      where: {
        id: reviewId,
        productId,
      },
    });
  }

  async updateReview(
    reviewId: string,
    fitFeedback: FitFeedback | null,
  ): Promise<Review> {
    return this.prisma.review.update({
      where: {
        id: reviewId,
      },
      data: {
        fitFeedback,
      },
    });
  }

  // Menghitung seluruh review yang terhubung dengan productId tertentu.
  // Review tanpa fit feedback (null) tetap dihitung.
  async countByProductId(productId: string): Promise<number> {
    return this.prisma.review.count({
      where: {
        productId,
      },
    });
  }

  // Mengambil feedback fitting yang tidak null dari seluruh review produk.
  async findFitFeedbackByProductId(productId: string): Promise<FitFeedback[]> {
    const reviews = await this.prisma.review.findMany({
      where: {
        productId,
        fitFeedback: {
          not: null,
        },
      },
      select: {
        fitFeedback: true,
      },
    });

    return reviews.map((review) => review.fitFeedback!);
  }
}
