
jest.mock('./reviews.service', () => ({
  ReviewsService: jest.fn().mockImplementation(() => ({
    findOne: jest.fn(),
  })),
}));

import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { ReviewsController } from './reviews.controller';
import { ReviewsService } from './reviews.service';
import { ReviewEventsService } from './review-events.service';

describe('Reviews HTTP SSE Integration', () => {
  let app: INestApplication;
  let reviewEventService: ReviewEventsService;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [ReviewsController],
      providers: [
        {
          provide: ReviewsService,
          useValue: { findOne: jest.fn() },
        },
        ReviewEventsService,
      ],
    }).compile();

    app = module.createNestApplication();
    await app.listen(0);

    reviewEventService = app.get(ReviewEventsService);
  });

  afterAll(async () => {
    await app.close();
  });

  it('harus mengirim event melalui HTTP SSE', async () => {
    const productId = 'produk-123';
    const abortController = new AbortController();

    try {
      const address = app.getHttpServer().address();
      const port = address.port;

      const response = await fetch(
        `http://localhost:${port}/products/${productId}/review-summary/events`,
        {
          headers: {
            Accept: 'text/event-stream',
          },
          signal: abortController.signal,
        },
      );

      expect(response.status).toBe(200);
      expect(response.headers.get('content-type')).toContain(
        'text/event-stream',
      );

      const reader = response.body!.getReader();
      const decoder = new TextDecoder();
      let received = '';

      reviewEventService.publish(productId);

      while (!received.includes('event: review-summary.updated')) {
        const { value, done } = await reader.read();

        if (done) {
          break;
        }

        received += decoder.decode(value, { stream: true });
      }

      expect(received).toContain('event: review-summary.updated');
      expect(received).toContain(productId);
    } finally {
      abortController.abort();
    }
  }, 10000);
});
