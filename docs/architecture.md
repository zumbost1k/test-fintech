# Architecture

```mermaid
flowchart LR
  Operator --> UI[Typed browser console]
  UI -->|REST + JWT| API[NestJS capacity API]
  Client -->|REST + JWT| API
  API --> Domain[Capacity domain services]
  Domain --> PG[(PostgreSQL)]
  API --> Redis[(Redis rate limiting)]
  Treasury --> Kafka[(Kafka)]
  Kafka --> Consumer[Treasury consumer]
  Consumer --> Reconciliation[Reconciliation service]
  Reconciliation --> PG
  PG --> Outbox[Outbox publisher]
  Outbox --> Kafka
  Prometheus --> Metrics[/metrics]
```

## Boundaries

- `capacity` owns synchronous reserve, release, and availability operations.
- `ui` serves a dependency-free TypeScript console; its local token issuer is disabled by default
  and never participates in financial correctness.
- `reconciliation` applies authoritative treasury snapshots while preserving API ledger entries
  after the supplied watermark.
- `idempotency` owns durable REST command deduplication.
- `outbox` publishes committed domain events with at-least-once delivery.
- `infrastructure` contains PostgreSQL, Kafka, and Redis adapters.

PostgreSQL is the operational source of truth. Redis is deliberately excluded from financial
correctness. Kafka events are idempotent and programs are used as message keys to preserve
per-program ordering.

## Complexity

- Capacity reads are O(1) from the program balance row.
- Reservation is one conditional indexed row update plus O(1) inserts.
- Release serializes only operations for the same invoice using a row lock.
- Reconciliation local-delta lookup is an indexed range aggregation by program/version.
- Outbox processing is bounded to 100 events per poll and uses `SKIP LOCKED` for horizontal
  workers.
