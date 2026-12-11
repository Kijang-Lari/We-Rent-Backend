import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { Product } from '../../generated/prisma/client';

@Injectable()
export class ReviewsRepository {
  constructor(private readonly prisma: PrismaService) {}
  //Menemukan apakah id porduct ada didatabase atau tidak 
  async findProductById(productId: string): Promise<Product | null> {
    return this.prisma.product.findUnique({
      where: {
        id: productId
      }
    })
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
}