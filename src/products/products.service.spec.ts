// Mengganti ProductsRepository asli dengan mock agar unit test
// tidak perlu mengakses Prisma atau database.
jest.mock('./products.repository', () => ({
  ProductsRepository: jest.fn(),
}));

import { NotFoundException } from '@nestjs/common';
import type { ProductsRepository } from './products.repository';
import { ProductsService } from './products.service';

describe('ProductsService', () => {
  const repository = { findPage: jest.fn(), findById: jest.fn() };
  let service: ProductsService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new ProductsService(repository as unknown as ProductsRepository);
  });

  it('returns one page of products with page metadata', async () => {
    const items = [{ id: 'p1', name: 'Ivory Lace Midi Dress' }];
    repository.findPage.mockResolvedValue({ items, total: 45 });

    const result = await service.findAll(3, 20);

    expect(repository.findPage).toHaveBeenCalledWith(40, 20);
    expect(result).toEqual({
      data: items,
      meta: { page: 3, limit: 20, total: 45, totalPages: 3 },
    });
  });

  it('returns the product details', async () => {
    const product = { id: 'p1', name: 'Ivory Lace Midi Dress' };
    repository.findById.mockResolvedValue(product);

    await expect(service.findOne('p1')).resolves.toEqual(product);
  });

  it('throws 404 for an unknown product', async () => {
    repository.findById.mockResolvedValue(null);

    await expect(service.findOne('missing')).rejects.toThrow(NotFoundException);
  });
});
