import { Module } from '@nestjs/common';
import { OrdersController } from './orders.controller';
import { OrdersProducerService } from './orders.producer';

@Module({
  controllers: [OrdersController],
  providers: [OrdersProducerService],
})
export class OrdersModule {}
