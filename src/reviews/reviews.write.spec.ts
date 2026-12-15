jest.mock('./reviews.repository', () => ({
  ReviewsRepository: jest.fn(),
}));

import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import { FitFeedback } from '../../generated/prisma/enums';
import { ReviewsController } from './reviews.controller';
import { ReviewsRepository } from './reviews.repository';
import { ReviewsService } from './reviews.service';
import { ReviewEventsService } from './review-events.service';

const PRODUCT_ID = '00000000-0000-4000-a000-000000000001';
const REVIEW_ID = '00000000-0000-4000-a000-000000000002';

describe('Review write API and SSE events', () => {
  let app: INestApplication;
  let baseUrl: string;

  const reviewsRepository = {
    findProductById: jest.fn(),
    createReview: jest.fn(),
    findReviewByIdAndProductId: jest.fn(),
    updateReview: jest.fn(),
    countByProductId: jest.fn(),
    findFitFeedbackByProductId: jest.fn(),
  };

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [ReviewsController],
      providers: [
        ReviewsService,
        ReviewEventsService,
        { provide: ReviewsRepository, useValue: reviewsRepository },
      ],
    }).compile();

    app = module.createNestApplication();
    await app.listen(0);
    baseUrl = await app.getUrl();
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterAll(async () => {
    await app.close();
  });

  async function connectToEvents(
    productId: string,
    abortController: AbortController,
  ) {
    return fetch(`${baseUrl}/products/${productId}/review-summary/events`, {
      headers: { Accept: 'text/event-stream' },
      signal: abortController.signal,
    });
  }

  async function readUpdateEvent(response: Response): Promise<string> {
    const reader = response.body!.getReader();
    const decoder = new TextDecoder();
    let received = '';

    while (!received.includes('event: review-summary.updated')) {
      const { value, done } = await reader.read();
      if (done) {
        break;
      }
      received += decoder.decode(value, { stream: true });
    }

    return received;
  }

  it('creates a review and publishes an SSE update', async () => {
    const createdReview = {
      id: REVIEW_ID,
      productId: PRODUCT_ID,
      fitFeedback: FitFeedback.TRUE_TO_SIZE,
      createdAt: new Date('2026-12-15T00:00:00.000Z'),
    };
    reviewsRepository.findProductById.mockResolvedValue({ id: PRODUCT_ID });
    reviewsRepository.createReview.mockResolvedValue(createdReview);

    const abortController = new AbortController();
    try {
      const eventsResponse = await connectToEvents(PRODUCT_ID, abortController);
      const response = await fetch(
        `${baseUrl}/products/${PRODUCT_ID}/reviews`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fitFeedback: FitFeedback.TRUE_TO_SIZE }),
        },
      );

      expect(response.status).toBe(201);
      expect(await response.json()).toMatchObject({
        id: REVIEW_ID,
        productId: PRODUCT_ID,
        fitFeedback: FitFeedback.TRUE_TO_SIZE,
      });
      expect(await readUpdateEvent(eventsResponse)).toContain(PRODUCT_ID);
    } finally {
      abortController.abort();
    }
  }, 10000);

  it('updates a review and publishes an SSE update', async () => {
    const existingReview = {
      id: REVIEW_ID,
      productId: PRODUCT_ID,
      fitFeedback: FitFeedback.RUNS_SMALL,
      createdAt: new Date('2026-12-15T00:00:00.000Z'),
    };
    const updatedReview = {
      ...existingReview,
      fitFeedback: FitFeedback.TRUE_TO_SIZE,
    };
    reviewsRepository.findReviewByIdAndProductId.mockResolvedValue(
      existingReview,
    );
    reviewsRepository.updateReview.mockResolvedValue(updatedReview);

    const abortController = new AbortController();
    try {
      const eventsResponse = await connectToEvents(PRODUCT_ID, abortController);
      const response = await fetch(
        `${baseUrl}/products/${PRODUCT_ID}/reviews/${REVIEW_ID}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fitFeedback: FitFeedback.TRUE_TO_SIZE }),
        },
      );

      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({
        id: REVIEW_ID,
        productId: PRODUCT_ID,
        fitFeedback: FitFeedback.TRUE_TO_SIZE,
      });
      expect(await readUpdateEvent(eventsResponse)).toContain(PRODUCT_ID);
    } finally {
      abortController.abort();
    }
  }, 10000);

  it('accepts null fit feedback when creating a review', async () => {
    const createdReview = {
      id: REVIEW_ID,
      productId: PRODUCT_ID,
      fitFeedback: null,
      createdAt: new Date('2026-12-15T00:00:00.000Z'),
    };
    reviewsRepository.findProductById.mockResolvedValue({ id: PRODUCT_ID });
    reviewsRepository.createReview.mockResolvedValue(createdReview);

    const response = await fetch(`${baseUrl}/products/${PRODUCT_ID}/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fitFeedback: null }),
    });

    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({ fitFeedback: null });
  });

  it('does not publish when the fit feedback is unchanged', async () => {
    const existingReview = {
      id: REVIEW_ID,
      productId: PRODUCT_ID,
      fitFeedback: FitFeedback.TRUE_TO_SIZE,
      createdAt: new Date('2026-12-15T00:00:00.000Z'),
    };
    reviewsRepository.findReviewByIdAndProductId.mockResolvedValue(
      existingReview,
    );
    const publish = jest.spyOn(app.get(ReviewEventsService), 'publish');

    try {
      const response = await fetch(
        `${baseUrl}/products/${PRODUCT_ID}/reviews/${REVIEW_ID}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fitFeedback: FitFeedback.TRUE_TO_SIZE }),
        },
      );

      expect(response.status).toBe(200);
      expect(reviewsRepository.updateReview).not.toHaveBeenCalled();
      expect(publish).not.toHaveBeenCalled();
    } finally {
      publish.mockRestore();
    }
  });

  it('rejects invalid feedback without writing', async () => {
    const response = await fetch(`${baseUrl}/products/${PRODUCT_ID}/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fitFeedback: 'INVALID' }),
    });

    expect(response.status).toBe(400);
    expect(reviewsRepository.findProductById).not.toHaveBeenCalled();
  });
});
