import { Module } from '@nestjs/common';
import { MetricsModule } from './metrics/metrics.module';
import { OrdersConsumerModule } from './orders/orders.module';
import { PersistenceModule } from './persistence/persistence.module';

@Module({
  imports: [PersistenceModule, OrdersConsumerModule, MetricsModule],
})
export class AppModule {}
