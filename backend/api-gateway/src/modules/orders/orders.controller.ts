import { Body, Controller, Get, Post } from '@nestjs/common';
import { OrdersProducerService } from './orders.producer';
import { randomUUID } from 'crypto';
import { OrderCreatedEvent } from './types';

class OrdersBody {
  count?: number;
  payloadBytes?: number;
}

@Controller()
export class OrdersController {
  constructor(private readonly producer: OrdersProducerService) {}

  @Get('/health')
  health() { return { ok: true }; }

  @Post('/orders')
  async createBulk(@Body() body: OrdersBody) {
    const count = body.count ?? 1000;
    const payloadBytes = body.payloadBytes ?? 256;

    const topic = this.producer.getTopic();
    const pad = (size: number) => 'x'.repeat(Math.max(0, size));

    const messages: Array<{ key: string; value: string }> = new Array(count).fill(0).map(() => {
      const evt: OrderCreatedEvent = {
        id: randomUUID(),
        customerId: 'c_' + Math.floor(Math.random() * 1e6),
        amount: Math.round(Math.random() * 50000) / 100,
        payload: pad(payloadBytes),
        ts: Date.now(),
      };
      return {
        key: evt.id,
        value: JSON.stringify(evt),
      };
    });

    console.log(`Producing ${count} messages to topic "${topic}" with payload size ${payloadBytes} bytes`);
    console.log(`Messages: ${JSON.stringify(messages)}`);

    // Send in chunks to avoid enormous request payloads
    const chunkSize = 5000;
    for (let i = 0; i < messages.length; i += chunkSize) {
      const slice = messages.slice(i, i + chunkSize);
      await this.producer.produceBatch(slice);
    }

    console.log(`Sent ${count} messages to topic "${topic}"`);
    return { enqueued: count, topic };
  }
}
