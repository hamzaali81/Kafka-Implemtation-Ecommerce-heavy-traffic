import { Module } from '@nestjs/common';
import { OrdersConsumerService } from './orders.consumer';
import { MetricsService } from '../metrics/metrics.service';
import { PersistenceModule } from '../persistence/persistence.module';

@Module({
  imports: [PersistenceModule],
  providers: [OrdersConsumerService, MetricsService],
  exports: [MetricsService],
})
export class OrdersConsumerModule {}
