import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { Product } from '../../generated/prisma/client';

@Injectable()
export class ReviewsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findProductById(productId: string): Promise<Product | null> {
    return this.prisma.product.findUnique({
      where: {
        id: productId
      }
    })
  }

  //karena layer ini berkomunikasi dengan database, jadi aku pakai async
  async countByProductId(productId: string): Promise<number> {
    return this.prisma.review.count({
      where: {
        productId: productId,
      }
    })
  }

  




}