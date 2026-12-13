import { ReviewEventsService } from './review-events.service';

describe('ReviewEventsService', () => {
  let service: ReviewEventsService;

  beforeEach(() => {
    service = new ReviewEventsService();
  });

  //Tes 1
  it('produkId harus menghasilkan nilai yang cocok dengan review summary updated', () => {
    const productId = 'produk-123';
    const stream = service.subscribe(productId);

    const terimaEvent: MessageEvent[] = [];
    const subscribtion = stream.subscribe((e) => {
        terimaEvent.push(e)
    })

    service.publish(productId);
    expect(terimaEvent).toHaveLength(1);

    expect(terimaEvent[0]).toMatchObject({
        type: 'review-summary.updated',
        data: {
            productId: productId,
        }
    })
    subscribtion.unsubscribe();
  })

  //Tes 2





  
});