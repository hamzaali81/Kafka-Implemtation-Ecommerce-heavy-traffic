import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Order, OrderDocument } from '../schemas/order.schema';

interface OrderEvent {
  id: string;
  customerId: string;
  amount: number;
  payload: string;
  ts: number;
}

@Injectable()
export class OrdersRepository implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(OrdersRepository.name);
  private queue: OrderEvent[] = [];
  private timer: NodeJS.Timeout | null = null;
  private readonly FLUSH_MS = 200;
  private readonly BATCH_SIZE = 1000;

  constructor(@InjectModel(Order.name) private readonly model: Model<OrderDocument>) {}

  onModuleInit() {
    this.timer = setInterval(() => this.flush().catch(() => {}), this.FLUSH_MS);
    this.logger.log(`OrdersRepository batching enabled: ${this.BATCH_SIZE} / ${this.FLUSH_MS}ms`);
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  enqueue(evt: OrderEvent) {
    this.queue.push(evt);
    if (this.queue.length >= this.BATCH_SIZE) void this.flush();
  }

  async flush() {
    if (this.queue.length === 0) return;
    const batch = this.queue.splice(0, this.BATCH_SIZE);
    try {
      const ops = batch.map((e) => ({
        updateOne: {
          filter: { id: e.id },
          update: {
            $setOnInsert: {
              id: e.id,
              customerId: e.customerId,
              amount: e.amount,
              payload: e.payload,
              ts: e.ts,
              processedAt: new Date(),
            },
          },
          upsert: true,
        },
      }));
      await this.model.bulkWrite(ops, { ordered: false });
      this.logger.debug(`Upserted batch: ${batch.length}`);
    } catch (err) {
      this.logger.error('Bulk upsert failed', err as any);
      for (const e of batch) {
        try {
          await this.model.updateOne(
            { id: e.id },
            { $setOnInsert: { ...e, processedAt: new Date() } },
            { upsert: true },
          );
        } catch (e2) {
          this.logger.error(`Failed upsert for ${e.id}`, e2 as any);
        }
      }
    }
  }
}
