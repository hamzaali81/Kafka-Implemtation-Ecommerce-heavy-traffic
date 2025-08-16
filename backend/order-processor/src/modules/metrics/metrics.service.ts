import { Injectable } from '@nestjs/common';
import { interval, map, Observable, Subject } from 'rxjs';

@Injectable()
export class MetricsService {
  private processedTotal = 0;
  private errorsTotal = 0;

  private windowProcessed = 0;
  private latencySamples: number[] = [];
  private sse$ = new Subject<any>();

  constructor() {
    // Emit metrics every second
    interval(1000).subscribe(() => {
      const p50 = this.percentile(this.latencySamples, 50);
      const p95 = this.percentile(this.latencySamples, 95);
      const payload = {
        ts: Date.now(),
        processedPerSec: this.windowProcessed,
        processedTotal: this.processedTotal,
        errorsTotal: this.errorsTotal,
        p50,
        p95,
      };
      this.sse$.next(payload);
      this.windowProcessed = 0;
      this.latencySamples = [];
    });
  }

  recordProcessed(latencyMs: number) {
    this.processedTotal++;
    this.windowProcessed++;
    this.latencySamples.push(latencyMs);
  }

  recordError() { this.errorsTotal++; }

  getMetricsOnce() {
    const p50 = this.percentile(this.latencySamples, 50);
    const p95 = this.percentile(this.latencySamples, 95);
    return {
      ts: Date.now(),
      processedPerSec: this.windowProcessed,
      processedTotal: this.processedTotal,
      errorsTotal: this.errorsTotal,
      p50,
      p95,
    };
  }

  sseStream(): Observable<MessageEvent> {
    return this.sse$.pipe(map((data) => ({ data }) as MessageEvent));
  }

  private percentile(samples: number[], p: number): number {
    if (!samples.length) return 0;
    const sorted = [...samples].sort((a, b) => a - b);
    const idx = Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length));
    return sorted[idx] ?? 0;
    }
}
