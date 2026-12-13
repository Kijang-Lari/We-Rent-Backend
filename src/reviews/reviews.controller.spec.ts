
jest.mock('./reviews.service', () => ({
  ReviewsService: jest.fn().mockImplementation(() => ({
    findOne: jest.fn(),
  })),
}));

import { Test, TestingModule } from '@nestjs/testing';
import { ReviewsController } from './reviews.controller';
import { ReviewsService } from './reviews.service';
import { ReviewEventsService } from './review-events.service';

describe('ReviewsController', () => {
  let controller: ReviewsController;
  let reviewEventsService: ReviewEventsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ReviewsController],
      providers: [
        {
          provide: ReviewsService,
          useValue: {
            findOne: jest.fn(),
          },
        },
        {
          provide: ReviewEventsService,
          useValue: {
            subscribe: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get<ReviewsController>(ReviewsController);
    reviewEventsService = module.get<ReviewEventsService>(ReviewEventsService);
  });

  it('controller harus berhasil dibuat', () => {
    expect(controller).toBeDefined();
  });

  it('harus subscribe ke event berdasarkan productId', () => {
    const productId = 'produk-123';
    const mockObservable = {
      subscribe: jest.fn(),
    };

    jest
      .spyOn(reviewEventsService, 'subscribe')
      .mockReturnValue(mockObservable as any);

    const result = controller.reviewSummaryEvents(productId);

    expect(reviewEventsService.subscribe).toHaveBeenCalledWith(productId);
    expect(result).toBe(mockObservable);
  });
});
