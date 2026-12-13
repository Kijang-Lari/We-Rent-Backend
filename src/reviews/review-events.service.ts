import { Injectable } from "@nestjs/common";
import { Subject, Observable, finalize } from "rxjs";

@Injectable()
export class ReviewEventsService {
    private readonly productEvents = new Map<string, Subject<MessageEvent>>();

    subscribe(productId: string): Observable<MessageEvent>{
        let subject = this.productEvents.get(productId);

        if(!subject) {
            subject = new Subject<MessageEvent>();
            this.productEvents.set(productId, subject)
        }
        return subject.asObservable().pipe(
            finalize(() => {
                if(subject.observed === false && this.productEvents.get(productId) === subject) {
                    this.productEvents.delete(productId)
                }
            })
        )
    }

    publish(productId: string): void {
        const subject = this.productEvents.get(productId);

        if(!subject) {
            return
        }
        subject.next({
            type: 'review-summary.updated',
            data: { productId }
        } as MessageEvent )
    }

    
}   