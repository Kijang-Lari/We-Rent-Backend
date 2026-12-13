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
  it('Produk A tidak boleh menerima produk B', () => {
    const produkA = 'ProdukA-123';
    const produkB = 'ProdukB-123';

    const streamA = service.subscribe(produkA);
    const streamB = service.subscribe(produkB);

    const terimaEventA: MessageEvent[] = [];
    const terimaEventB: MessageEvent[] = [];

    const subscribtionA = streamA.subscribe((produk) => {
        terimaEventA.push(produk)
    });
    const subscribtionB = streamB.subscribe((produk) => {
        terimaEventB.push(produk)
    });

    service.publish(produkA);
    expect(terimaEventA).toHaveLength(1);
    expect(terimaEventB).toHaveLength(0);

    subscribtionA.unsubscribe();
    subscribtionB.unsubscribe();
    
  })

  //Tes 3 
  it('Harusnya listener berhenti menerima event setelah unsubcribe', () => {
    const productId = 'produk-123';
    const stream = service.subscribe(productId);

    const terimaEvent: MessageEvent[] = [];
    const subscription = stream.subscribe((item) => {
        terimaEvent.push(item)
    })

    subscription.unsubscribe()

    service.publish(productId);
    expect(terimaEvent).toHaveLength(0)

  })






});