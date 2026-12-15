import { ReviewEventsService } from './review-events.service';
import { MessageEvent } from '@nestjs/common';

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
  });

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
  });

  //Tes 3 
  it('Harusnya listener berhenti menerima event setelah unsubcribe', () => {
    const productId = 'produk-123';
    const stream = service.subscribe(productId);

    const terimaEvent: MessageEvent[] = [];
    const subscription = stream.subscribe((item) => {
        terimaEvent.push(item)
    })

    subscription.unsubscribe();

    service.publish(productId);
    expect(terimaEvent).toHaveLength(0);
  });

  //Tes 4
  it('Multiple listener pada produk yang sama', () => {
    const productId = 'produk-123';

    const streamA = service.subscribe(productId);
    const streamB = service.subscribe(productId);

    const terimaEventA: MessageEvent[] = [];
    const terimaeventB: MessageEvent[] = [];

    const subscribtionA = streamA.subscribe((item) => {
        terimaEventA.push(item)
    });
    const subscribtionB = streamB.subscribe((item) => {
        terimaeventB.push(item)
    });

    service.publish(productId)
    expect(terimaEventA).toHaveLength(1);
    expect(terimaeventB).toHaveLength(1);

    subscribtionA.unsubscribe();
    subscribtionB.unsubscribe();
  })

  //Tes 5
  it('Event tidak boleh hilang ketika ada satu user disconnect', () => {
        const productId = 'produk-123';

        const streamA = service.subscribe(productId);
        const streamB = service.subscribe(productId);

        const terimaEventA: MessageEvent[] = [];
        const terimaEventB: MessageEvent[] = [];

        const subscribtionA = streamA.subscribe((item) => {
            terimaEventA.push(item)
        });
        const subscribtionB = streamB.subscribe((item) => {
            terimaEventB.push(item)
        });

        subscribtionA.unsubscribe();

        service.publish(productId);
        expect(terimaEventA).toHaveLength(0);
        expect(terimaEventB).toHaveLength(1);

        subscribtionB.unsubscribe();
  })

  //Tes 6
  it('Subject harus dibersihkan ketika semua user disconnect', () => {
        const productId = 'produk-123';
        
        const streamA = service.subscribe(productId);
        const terimaEventA: MessageEvent[] = [];
        const subscribtionA = streamA.subscribe((item) => {
            terimaEventA.push(item)
        });
        subscribtionA.unsubscribe();

        const streamB = service.subscribe(productId);
        const terimaEventB: MessageEvent[] = [];
        const subscribtionB = streamB.subscribe((item) => {
            terimaEventB.push(item)
        });

        service.publish(productId);
        expect(terimaEventB).toHaveLength(1);

        subscribtionB.unsubscribe();
  })

});