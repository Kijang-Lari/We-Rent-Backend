// Repository asli diganti mock agar test tidak memuat Prisma atau database.
jest.mock('./products.repository', () => ({ ProductsRepository: jest.fn() }));
jest.mock('../reviews/reviews.repository', () => ({
  ReviewsRepository: jest.fn(),
}));

import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { ReviewsController } from '../reviews/reviews.controller';
import { ReviewsService } from '../reviews/reviews.service';
import { ProductsController } from './products.controller';
import { ProductsService } from './products.service';
import { ReviewEventsService } from '../reviews/review-events.service';
import { subscribe } from 'diagnostics_channel';

const PRODUCT_ID = '00000000-0000-4000-a000-000000000002';

describe('ProductsController (HTTP)', () => {
  let app: INestApplication<App>;
  const productsService = { findAll: jest.fn(), findOne: jest.fn() };
  const reviewsService = { findOne: jest.fn() };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      // ReviewsController juga didaftarkan untuk memastikan kedua controller
      // dengan prefix /products tidak saling menutupi route.
      controllers: [ProductsController, ReviewsController],
      providers: [
        { provide: ProductsService, useValue: productsService },
        { provide: ReviewsService, useValue: reviewsService },
        { provide: ReviewEventsService, useValue: { subscribe: jest.fn(), publish: jest.fn() }}
      ],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    productsService.findAll.mockResolvedValue({ data: [], meta: {} });
    productsService.findOne.mockResolvedValue({ id: PRODUCT_ID });
  });

  it('GET /products uses page 1 and limit 20 by default', async () => {
    await request(app.getHttpServer()).get('/products').expect(200);
    expect(productsService.findAll).toHaveBeenCalledWith(1, 20);
  });

  it.each(['page=0', 'page=abc', 'limit=0', 'limit=51'])(
    'GET /products?%s returns 400',
    async (query) => {
      await request(app.getHttpServer()).get(`/products?${query}`).expect(400);
      expect(productsService.findAll).not.toHaveBeenCalled();
    },
  );

  it('GET /products/:id returns the product', async () => {
    await request(app.getHttpServer())
      .get(`/products/${PRODUCT_ID}`)
      .expect(200, { id: PRODUCT_ID });
  });

  it('GET /products/:id returns 400 for an ID that is not a UUID', async () => {
    await request(app.getHttpServer()).get('/products/not-a-uuid').expect(400);
    expect(productsService.findOne).not.toHaveBeenCalled();
  });

  // Regression: token sesi shopper tidak boleh membuat endpoint publik gagal.
  it('stays public when a shopper Authorization header is sent', async () => {
    const server = app.getHttpServer();
    const header = 'Bearer shopper-session-token';
    await request(server)
      .get('/products')
      .set('Authorization', header)
      .expect(200);
    await request(server)
      .get(`/products/${PRODUCT_ID}`)
      .set('Authorization', header)
      .expect(200);
  });

  it('routes review-summary requests to ReviewsController', async () => {
    reviewsService.findOne.mockResolvedValue({ reviewCount: 6 });

    await request(app.getHttpServer())
      .get(`/products/${PRODUCT_ID}/review-summary`)
      .expect(200, { reviewCount: 6 });
    expect(productsService.findOne).not.toHaveBeenCalled();
  });
});
