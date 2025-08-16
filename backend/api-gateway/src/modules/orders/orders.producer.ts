import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { Kafka, Partitioners, Producer, logLevel } from 'kafkajs';

@Injectable()
export class OrdersProducerService implements OnModuleInit, OnModuleDestroy {
  private producer!: Producer;
  private kafka!: Kafka;
  private topic: string;

  constructor() {
    const brokers = (process.env.KAFKA_BROKERS || 'localhost:9094').split(',');
    this.topic = process.env.ORDERS_TOPIC || 'orders.created';

    this.kafka = new Kafka({
      brokers,
      clientId: 'api-gateway',
      logLevel: logLevel.NOTHING,
    });

    this.producer = this.kafka.producer({
      allowAutoTopicCreation: true,
      createPartitioner: Partitioners.DefaultPartitioner,
      idempotent: false, // set true in prod with multi-broker
      maxInFlightRequests: 5,
    });
  }

  async onModuleInit() {
    await this.producer.connect();
    console.log(`[producer] connected to ${process.env.KAFKA_BROKERS}`);
  }

  async onModuleDestroy() {
    await this.producer.disconnect();
  }

  async produceBatch(messages: Array<{ key: string; value: string }>) {
    await this.producer.send({
      topic: this.topic,
      compression: 1, // GZIP
      acks: -1,       // all
      messages,
    });
  }

  getTopic() {
    return this.topic;
  }
}
