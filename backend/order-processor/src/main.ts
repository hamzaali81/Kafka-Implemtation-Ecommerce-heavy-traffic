import 'reflect-metadata';
import * as dotenv from 'dotenv';
dotenv.config();
import { NestFactory } from '@nestjs/core';
import { AppModule } from './modules/app.module';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
async function bootstrap() {
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });

  // Connect Kafka microservice
  const brokers = (process.env.KAFKA_BROKERS || 'localhost:9094').split(',');
  const topic = process.env.ORDERS_TOPIC || 'orders.created';

  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.KAFKA,
    options: {
      client: {
        clientId: 'order-processor',
        brokers,
      },
      consumer: {
        groupId: 'order-processor-group',
        allowAutoTopicCreation: true,
      },
      subscribe: {
        topics: [topic],
        fromBeginning: false,
      },
      run: {
        // high-throughput defaults (tweak as needed)
        autoCommit: true,
      }
    }
  });

  await app.startAllMicroservices();
  await app.listen(3002);
  console.log(`Order Processor listening on http://localhost:3002`);
}
bootstrap();
