import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ProductsRepository {
  constructor(private readonly prisma: PrismaService) {}

  // Satu halaman product (terbaru dulu) beserta jumlah seluruh product.
  async findPage(skip: number, take: number) {
    const [items, total] = await this.prisma.$transaction([
      this.prisma.product.findMany({
        select: {
          id: true,
          name: true,
          rentalPrice: true,
          rentalDurationDays: true,
          imageUrl: true,
        },
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        skip,
        take,
      }),
      this.prisma.product.count(),
    ]);
    return { items, total };
  }

  findById(id: string) {
    return this.prisma.product.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        description: true,
        rentalPrice: true,
        rentalDurationDays: true,
        imageUrl: true,
        createdAt: true,
      },
    });
  }
}
