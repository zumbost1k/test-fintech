# Program Capacity Service

A production-oriented fintech backend and lightweight web console for managing financing-program
capacity, invoice reservations, repayments, FX conversion, and treasury reconciliation.

The service prevents concurrent oversubscription, stores financial values without floating-point
arithmetic, and keeps REST commands, ledger entries, idempotency records, and domain events
transactionally consistent.

## Quick start

### Requirements

- Docker Desktop with Docker Compose
- At least 4 GB of free memory for the local stack
- Node.js 24 and pnpm 11 only when running tests or developing outside Docker

### Start the application

From the project directory:

```bash
docker compose up --build -d
```

The first startup may take 20–60 seconds while PostgreSQL migrations run and Kafka elects its
leaders. Check the containers with:

```bash
docker compose ps
```

The application is ready when the following page reports `status: up`:

- [Readiness check](http://localhost:3000/health/ready)

Then open:

- [Capacity Console](http://localhost:3000)

No terminal-generated token is required for normal local use.

## Using the web console

The first migration creates a sample USD financing program with a $10,000,000 limit:

```text
11111111-1111-4111-8111-111111111111
```

This program ID is pre-filled in the UI.

### 1. Sign in

Click **Local sign-in** in the top-right corner. A local JWT session is issued for eight hours. A
successful login produces all three visible signals:

- the status changes to `Local session active · 8h`;
- the button changes to `Reconnect local session`;
- a `Local sign-in successful` notification appears.

The token is stored in browser `sessionStorage` and is removed when the tab session ends. The
**Production JWT** field can be used instead when an external identity provider issues the token.

### 2. Check capacity

Keep the sample program ID or enter another financing-program UUID and click **Refresh**. The page
shows:

- total program limit;
- currently reserved amount;
- available amount;
- program version and last update time.

Capacity is read directly from the PostgreSQL source-of-truth balance row.

### 3. Add an invoice

In **Add invoice**, enter:

- a unique invoice number, for example `INV-2026-0001`;
- a positive amount with no more than two decimal places;
- one of the supported currencies: `USD`, `EUR`, `GBP`, or `PLN`.

Click **Create reservation**. On success, the reservation status is `ACTIVE`, program capacity is
updated, and the invoice number is copied to the release form automatically.

In this assignment, “adding an invoice” means reserving financing capacity. The service stores the
invoice identifier, amount, currency, fixed FX rate, released amounts, status, creator, timestamps,
and corresponding ledger entries. It is not a full accounts-payable system and does not store an
invoice PDF, supplier details, tax lines, or payment instructions.

### 4. Release a reservation

Use **Release reservation** after all or part of an invoice is repaid:

- enter a repayment amount to make a partial release; or
- select **Release the full remainder** to close the reservation completely.

A partial operation changes the status to `PARTIALLY_RELEASED`. Releasing the remaining amount
changes it to `RELEASED`. The original reservation-time FX rate is used for every release.

### 5. Review recent activity

The **Recent activity** section shows API responses and errors produced in the current browser tab.
It is a UI convenience, not a permanent invoice search screen. Durable operations remain stored in
PostgreSQL even after the browser tab is closed.

## Example usage scenarios

### Scenario A: USD invoice with two repayments

1. Sign in and refresh the sample program.
2. Create `INV-USD-001` for `1000.00 USD`.
3. The service reserves `1000.00 USD` and returns status `ACTIVE`.
4. Release `400.00`; the outstanding amount becomes `600.00` and the status becomes
   `PARTIALLY_RELEASED`.
5. Select **Release the full remainder** and submit again.
6. The outstanding amount becomes `0.00`, the status becomes `RELEASED`, and all capacity is
   returned to the program.

### Scenario B: EUR invoice financed by a USD program

1. Create `INV-EUR-001` for `1250.45 EUR`.
2. The seeded `EUR/USD` rate is `1.10`, so the service reserves `1375.50 USD` after financial
   rounding.
3. Partially or fully release the invoice in EUR.
4. Every release uses the original fixed `1.10` rate, even if a newer FX rate is later added.
5. The final cumulative release returns exactly the initially reserved USD amount, avoiding rounding
   drift.

### Scenario C: Insufficient capacity

1. Attempt to reserve more than the current available amount.
2. The API returns `409 Conflict` with an insufficient-capacity message.
3. No reservation, ledger entry, outbox event, or partial balance update is committed.

Concurrent requests receive the same guarantee because capacity is reserved with one conditional
PostgreSQL update rather than a read-then-write sequence.

## Managing the local stack

Start existing containers without rebuilding:

```bash
docker compose up -d
```

View application logs:

```bash
docker compose logs -f app
```

Stop containers while keeping data:

```bash
docker compose stop
```

Stop and remove containers while keeping PostgreSQL and Redis volumes:

```bash
docker compose down
```

Reset all local application data and recreate the sample program:

```bash
docker compose down -v
docker compose up --build -d
```

> `docker compose down -v` permanently deletes the local PostgreSQL and Redis data volumes. Do not
> use it when the current local data must be preserved.

All published development ports are bound to `127.0.0.1` and are not exposed to the local network.

## Local services

| Service             | Address                              | Purpose                              |
| ------------------- | ------------------------------------ | ------------------------------------ |
| Web UI and REST API | `http://localhost:3000`              | Capacity and invoice operations      |
| Readiness           | `http://localhost:3000/health/ready` | Dependency status                    |
| Prometheus metrics  | `http://localhost:3000/metrics`      | Application metrics endpoint         |
| PostgreSQL          | `localhost:55432`                    | Financial source of truth            |
| Redis               | `localhost:56379`                    | Rate limiting only                   |
| Kafka               | `localhost:9094`                     | Treasury input and domain events     |
| Prometheus UI       | `http://localhost:9090`              | Metrics queries                      |
| Grafana             | `http://localhost:3001`              | Local dashboards (`admin` / `admin`) |

## REST API

Every business endpoint requires a JWT. Write operations also require an `Idempotency-Key` header.
The web console manages local authentication and idempotency keys automatically.

```http
GET  /v1/programs/{programId}/capacity
POST /v1/programs/{programId}/reservations
POST /v1/programs/{programId}/reservations/{invoiceId}/releases
```

Create a reservation:

```json
{
  "invoiceId": "INV-2026-0001",
  "amount": "1250.45",
  "currency": "EUR"
}
```

Partially release it using the original invoice currency:

```json
{
  "amount": "500.00"
}
```

Send an empty object to release the full outstanding amount:

```json
{}
```

Reusing the same idempotency key with the same request safely replays the stored result. Reusing it
with a different request returns `409 Conflict`.

Swagger is available at `http://localhost:3000/docs` when the application runs outside production
mode.

## Configuration

Runtime settings are read from `process.env` and validated during startup. No application-level
fallbacks are embedded in the source code: every variable listed in `.env.example` is required.
For local development, copy `.env.example` to `.env`. Values supplied by the shell, CI, Docker, or
Kubernetes take precedence over values from `.env`.

| Variable             | Example value                                             | Purpose                                       |
| -------------------- | --------------------------------------------------------- | --------------------------------------------- |
| `DEFAULT_PROGRAM_ID` | `11111111-1111-4111-8111-111111111111`                    | Initial seed and UI default                   |
| `DATABASE_URL`       | `postgresql://capacity:capacity@127.0.0.1:55432/capacity` | Database connection                           |
| `JWT_ISSUER`         | `capacity-service-local`                                  | Expected token issuer                         |
| `JWT_AUDIENCE`       | `capacity-api`                                            | Expected token audience                       |
| `LOCAL_UI_DEV_AUTH`  | `true`                                                    | Enables the local UI token endpoint           |
| `KAFKA_ENABLED`      | `false`                                                   | Enables Kafka consumers and outbox publishing |
| `REDIS_ENABLED`      | `false`                                                   | Enables Redis rate limiting                   |

`.env.example` contains development-only examples, not production credentials. `JWT_SECRET` is
required in every environment, must contain at least 32 characters, and should be supplied through
a secret manager in production. Docker Compose supplies explicit container values; Kubernetes keeps
`LOCAL_UI_DEV_AUTH=false` and reads secrets from `capacity-service-secrets`.

Changing `DEFAULT_PROGRAM_ID` before the first migration changes both the seeded program ID and the
value delivered to the UI by `/ui/api/config`. Changing it for an existing database does not create
a new program; seed that program separately or reset the local volume first.

## Development without the application container

Copy the example environment file, start the infrastructure, install dependencies, and run NestJS:

```bash
cp .env.example .env
docker compose up -d postgres redis kafka
pnpm install
pnpm start:dev
```

PowerShell equivalent for the first command:

```powershell
Copy-Item .env.example .env
```

The UI TypeScript is compiled before the development server starts. Backend changes are watched by
NestJS; after changing UI TypeScript, restart `pnpm start:dev` or run `pnpm build:ui`.

To generate a local JWT manually for API clients:

```bash
pnpm token:dev
```

The token contains the `capacity:read` and `capacity:write` scopes. Production deployments should
use OAuth2/JWKS rather than the local symmetric signing key.

## Verification

Node.js 24 is required for host-side verification.

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

Integration tests require the local PostgreSQL container:

```bash
docker compose up -d postgres
RUN_E2E=true pnpm test:e2e
```

PowerShell:

```powershell
$env:RUN_E2E = 'true'
pnpm test:e2e
```

The test suite covers strict money/FX conversion, request hashing, treasury message guards, local UI
authentication, JWT enforcement, durable idempotency, partial/final FX-safe release, reconciliation
watermarks, duplicate treasury events, and concurrent attempts to exceed program capacity.

## Architecture and guarantees

### Technology stack

- Node.js 24 and strict TypeScript
- NestJS REST API and dependency-free TypeScript web UI
- PostgreSQL 16 with TypeORM migrations
- KafkaJS and transactional outbox publishing
- Redis rate limiting
- JWT scopes
- Prometheus and Grafana
- Docker Compose, Kubernetes manifests, and GitHub Actions
- Jest and Supertest

### Financial guarantees

- Monetary values use `bigint` minor units; JavaScript floating point is never used for financial
  calculations.
- A conditional indexed PostgreSQL update prevents oversubscription under concurrency.
- Reservation, ledger, idempotency result, and outbox event commit in one transaction.
- Partial releases use cumulative conversion and the original FX rate to prevent rounding drift.
- PostgreSQL is the operational source of truth; Redis is not part of financial correctness.
- Kafka events and REST writes are durably idempotent.
- Reconciliation preserves local operations after the treasury-provided program-version watermark.

Additional documentation:

- [Architecture](docs/architecture.md)
- [Assumptions](docs/assumptions.md)
- [Atomic capacity update ADR](docs/adr/0001-atomic-capacity-updates.md)
- [Fixed FX rate ADR](docs/adr/0002-fixed-fx-rate.md)
- [Reconciliation watermark ADR](docs/adr/0003-reconciliation-watermark.md)

## Treasury Kafka contract

Treasury snapshots are consumed from `treasury.program-capacity.v1` using `programId` as the Kafka
message key:

```json
{
  "schemaVersion": 1,
  "eventId": "treasury-event-0001",
  "programId": "11111111-1111-4111-8111-111111111111",
  "sourceVersion": "145",
  "includedProgramVersion": "42",
  "asOf": "2026-08-19T10:00:00.000Z",
  "currency": "USD",
  "totalLimit": "10000000.00",
  "reservedAmount": "3500000.00"
}
```

Versions are strings to avoid JSON integer precision loss. Invalid or business-conflicting messages
are published to `treasury.program-capacity.dlq.v1`; transient infrastructure failures are retried by
KafkaJS. The complete contract is available in
[the JSON Schema](docs/kafka-contracts/treasury-capacity-snapshot.schema.json).

## Security notes

- Business endpoints require JWT authentication and explicit scopes.
- `LOCAL_UI_DEV_AUTH=true` is intended only for the loopback-bound local Docker stack.
- Kubernetes explicitly sets `LOCAL_UI_DEV_AUTH=false`.
- Local JWTs are stored in browser `sessionStorage`, never `localStorage`.
- Security headers are configured through Helmet.
- Operational endpoints `/health/live`, `/health/ready`, and `/metrics` are intentionally
  unauthenticated for orchestration and must be network-restricted outside local development.
#   t e s t - f i n t e c h  
 