import { Controller, Logger } from '@nestjs/common';
import { Ctx, KafkaContext, MessagePattern, Payload } from '@nestjs/microservices';
import { MetricsService } from '../metrics/metrics.service';
import { OrdersRepository } from '../persistence/repo/orders.repository';

export interface OrderCreatedEvent {
  id: string;
  customerId: string;
  amount: number;
  payload: string;
  ts: number;
}

@Controller()
export class OrdersConsumerService {
  private readonly logger = new Logger(OrdersConsumerService.name);
  constructor(private readonly metrics: MetricsService, private readonly repo: OrdersRepository) {}

  @MessagePattern(process.env.ORDERS_TOPIC || 'orders.created')
  async handleOrder(@Payload() message: any, @Ctx() context: KafkaContext) {
    try {
      const value = message?.value?.toString?.() ?? JSON.stringify(message?.value ?? {});
      const evt: OrderCreatedEvent = typeof value === 'string' ? JSON.parse(value) : value;

      this.repo.enqueue(evt); // batched Mongo upsert

      const now = Date.now();
      const latency = Math.max(0, now - (evt.ts || now));
      this.metrics.recordProcessed(latency);
    } catch (err) {
      this.logger.error('Failed to process message', err as any);
      this.metrics.recordError();
    }
  }
}
