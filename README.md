# Kafka High-Throughput Demo — NestJS + React

This repo shows a **real-world, high-throughput** Kafka pipeline with:
- **Producer API (NestJS)** — HTTP endpoints to generate messages in bulk and push to Kafka.
- **Order Processor (NestJS microservice)** — Kafka consumer that processes messages and exposes **SSE metrics** (throughput & latency).
- **React Dashboard (Vite + React)** — Trigger bulk sends and watch live metrics.
- **Kafka Stack (Docker Compose)** — Zookeeper, Kafka broker with dual listeners (internal & external), and **Kafka UI** for inspection.

## Why Kafka? What problem does it solve?

In real systems (ad platforms, social schedulers, IoT, healthcare sync), data often arrives in bursts that would overwhelm a relational DB or a single service.
Kafka **decouples** producers from consumers and **buffers** surges with partitions so multiple consumers can process in parallel. It delivers:
- **High throughput**: millions of events per minute with batching & compression
- **Durability**: logs persisted to disk, replicated (in prod)
- **Scalability**: horizontal scale via partitions & consumer groups
- **Back-pressure handling**: slow consumers don't bring producers down

### Scenario used here (real-ish)
Imagine a **social media management SaaS** (or ecommerce) that publishes and tracks **orders/posts**. The API receives **spikes** (campaign launches) and must enqueue events quickly without blocking. A background **processor** consumes events and does the heavy lifting, allowing **smooth UX even at peak load**.

---

## Architecture

```
React (Dashboard)  ->  NestJS API (Producer)  ->  Kafka Topic (orders.created)  ->  NestJS Consumer (Processor)  -> Metrics (SSE)
                                                     |                                                        ^
                                                     |------------------- Kafka UI ---------------------------|
```

- **High-throughput tuning** used here:
  - Producer: acks=all, compression, batching (linger), partitioning (by key), retries
  - Topic: multiple partitions (default 8), scale consumers via **consumer group**
  - Consumer: parallelism via partitions + lightweight handler

> Tip: For real prod, add replication, idempotent producers, DLQ, schema validation, and observability.

---

## Quickstart

### 1) Start Kafka stack
```bash
docker compose up -d
```
- Kafka UI at http://localhost:8080

### 2) Set env
Create a `.env` at project root (we include `.env.example`):
```
KAFKA_BROKERS=localhost:9094
ORDERS_TOPIC=orders.created
```

### 3) Install & run services

#### API Gateway (producer)
```bash
cd backend/api-gateway
npm i
npm run dev
# runs on http://localhost:3001
```

#### Order Processor (consumer + SSE)
```bash
cd backend/order-processor
npm i
npm run dev
# runs on http://localhost:3002
# SSE at http://localhost:3002/metrics/sse
```

#### React Dashboard
```bash
cd frontend/dashboard
npm i
npm run dev
# http://localhost:5173
```

### 4) Fire a load
From the dashboard, click **Send 10k** or **Send 100k**.  
Watch **live throughput & p50/p95 latency** from the processor.

You can also hit the API directly:
```bash
curl -X POST http://localhost:3001/orders   -H "Content-Type: application/json"   -d '{"count": 10000, "payloadBytes": 256}'
```

---

## Files of interest

- `docker-compose.yml` — Zookeeper, Kafka (dual listeners), Kafka UI
- `backend/api-gateway` — NestJS app w/ KafkaJS producer
- `backend/order-processor` — NestJS hybrid app (HTTP + Kafka microservice) with SSE metrics
- `frontend/dashboard` — React (Vite) app for controls & charts
- `tools/generate-load.ts` — Pure KafkaJS load generator (optional)

---

## Scaling & Tuning Cheatsheet

**Topic & partitions**
- Start with **8–12 partitions** for hot topics; scale consumers in same group to match CPU.
- Use partition key (e.g., `orderId`) to keep in-order processing per entity.

**Producer**
- `acks=all` for safety (with replication); use `compression: gzip` or `snappy`
- Batch messages; tweak `lingerMs` (2–20ms) and `maxInFlightRequests` to balance latency/throughput
- Use **idempotent** producers + retries in prod

**Consumer**
- Keep handlers fast; move I/O to async pools/bulk APIs
- Commit offsets **after** side effects (at-least-once)
- For retries, use retry topics or a DLQ pattern

**Observability**
- Track per-partition lag, consumer rebalances, p50/p95/p99 latencies
- Expose metrics via Prometheus/OpenTelemetry

---

## Notes
- This demo uses single-broker & no replication for simplicity. Don't do that in prod :)
- If localhost access to Kafka fails, verify that `KAFKA_CFG_ADVERTISED_LISTENERS` matches your host (we expose `EXTERNAL://localhost:9094`).
