import { Controller, Get, Sse } from '@nestjs/common';
import { MetricsService } from './metrics.service';
import { Observable } from 'rxjs';

@Controller('metrics')
export class MetricsController {
  constructor(private readonly metrics: MetricsService) {}

  @Get()
  getOnce() { return this.metrics.getMetricsOnce(); }

  @Sse('sse')
  sse(): Observable<MessageEvent> {
    return this.metrics.sseStream();
  }
}
