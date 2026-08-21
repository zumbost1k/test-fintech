import { ValidationPipe } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { DataSource } from 'typeorm';

import { AppModule } from '@/app.module';
import {
  isCapacitySnapshot,
  isReleaseResponse,
  isReservationResponse,
} from '@/modules/capacity/types/capacity-response.guards';
import { SUPPORTED_CURRENCIES } from '@/modules/capacity/types/currency.constants';
import { ReconciliationService } from '@/modules/reconciliation/services/reconciliation.service';
import { TEST_CONFIG } from './config/test.config';
const describeE2e = process.env.RUN_E2E === 'true' ? describe : describe.skip;

describeE2e('Capacity API (e2e)', () => {
  let app: INestApplication | undefined;
  let server: Server;
  let dataSource: DataSource;
  let reconciliation: ReconciliationService;
  let authorization: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ forbidNonWhitelisted: true, transform: true, whitelist: true }),
    );
    await app.init();

    const rawServer: unknown = app.getHttpServer();

    if (!(rawServer instanceof Server)) {
      throw new TypeError('Nest application did not create an HTTP server');
    }

    server = rawServer as Server;

    dataSource = app.get(DataSource);
    reconciliation = app.get(ReconciliationService);
    const jwt = new JwtService({
      secret: TEST_CONFIG.jwtSecret,
      signOptions: {
        audience: TEST_CONFIG.jwtAudience,
        issuer: TEST_CONFIG.jwtIssuer,
        expiresIn: '1h',
      },
    });
    authorization = `Bearer ${jwt.sign({
      sub: 'e2e-user',
      scope: 'capacity:read capacity:write',
    })}`;
  });

  beforeEach(async () => {
    await dataSource.query(`
      TRUNCATE TABLE
        capacity_ledger,
        idempotency_records,
        invoice_reservations,
        outbox_events,
        reconciliation_runs,
        processed_kafka_events
      RESTART IDENTITY CASCADE;
      UPDATE financing_programs
      SET total_limit_minor = 1000000000,
          reserved_amount_minor = 0,
          version = 0,
          last_treasury_version = NULL,
          currency = 'USD';
    `);
  });

  afterAll(async () => {
    if (app !== undefined) {
      await app.close();
    }
  });

  it('authenticates every business endpoint', async () => {
    await request(server).get(`/v1/programs/${TEST_CONFIG.programId}/capacity`).expect(401);
  });

  it('exposes typed UI runtime configuration from the environment', async () => {
    const response = await request(server).get('/ui/api/config').expect(200);
    const body: unknown = response.body;

    expect(body).toEqual({
      defaultProgramId: TEST_CONFIG.programId,
      localAuthEnabled: TEST_CONFIG.localUiDevAuth,
      supportedCurrencies: SUPPORTED_CURRENCIES,
    });
    await request(server)
      .post('/ui/api/session')
      .expect(TEST_CONFIG.localUiDevAuth ? 200 : 404);
  });

  it('replays an idempotent reservation without reserving twice', async () => {
    const payload = { invoiceId: 'invoice-idempotent', amount: '100.00', currency: 'USD' };
    const first = await request(server)
      .post(`/v1/programs/${TEST_CONFIG.programId}/reservations`)
      .set('Authorization', authorization)
      .set('Idempotency-Key', 'reservation-idempotent-0001')
      .send(payload)
      .expect(201);
    const replay = await request(server)
      .post(`/v1/programs/${TEST_CONFIG.programId}/reservations`)
      .set('Authorization', authorization)
      .set('Idempotency-Key', 'reservation-idempotent-0001')
      .send(payload)
      .expect(201);

    const firstBody: unknown = first.body;
    const replayBody: unknown = replay.body;

    expect(isReservationResponse(firstBody)).toBe(true);
    expect(isReservationResponse(replayBody)).toBe(true);

    if (!isReservationResponse(firstBody) || !isReservationResponse(replayBody)) {
      throw new TypeError('Invalid reservation response');
    }

    expect(replayBody).toEqual(firstBody);
    expect(replayBody.capacity.reserved).toBe('100.00');
  });

  it('uses the original FX rate for a partial and final release', async () => {
    await request(server)
      .post(`/v1/programs/${TEST_CONFIG.programId}/reservations`)
      .set('Authorization', authorization)
      .set('Idempotency-Key', 'reservation-release-0001')
      .send({ invoiceId: 'invoice-release', amount: '100.00', currency: 'EUR' })
      .expect(201);

    const partial = await request(server)
      .post(`/v1/programs/${TEST_CONFIG.programId}/reservations/invoice-release/releases`)
      .set('Authorization', authorization)
      .set('Idempotency-Key', 'partial-release-0001')
      .send({ amount: '40.00' })
      .expect(200);
    const completed = await request(server)
      .post(`/v1/programs/${TEST_CONFIG.programId}/reservations/invoice-release/releases`)
      .set('Authorization', authorization)
      .set('Idempotency-Key', 'final-release-0001')
      .send({})
      .expect(200);

    const partialBody: unknown = partial.body;
    const completedBody: unknown = completed.body;

    if (!isReleaseResponse(partialBody) || !isReleaseResponse(completedBody)) {
      throw new TypeError('Invalid release response');
    }

    expect(partialBody.releasedProgramAmount.amount).toBe('44.00');
    expect(completedBody.releasedProgramAmount.amount).toBe('66.00');
    expect(completedBody.capacity.reserved).toBe('0.00');
  });

  it('never oversubscribes capacity under concurrent requests', async () => {
    const attempts = Array.from({ length: 20 }, (_, index) =>
      request(server)
        .post(`/v1/programs/${TEST_CONFIG.programId}/reservations`)
        .set('Authorization', authorization)
        .set('Idempotency-Key', `concurrency-key-${index.toString().padStart(4, '0')}`)
        .send({
          invoiceId: `concurrent-invoice-${index.toString().padStart(4, '0')}`,
          amount: '600000.00',
          currency: 'USD',
        }),
    );
    const responses = await Promise.all(attempts);
    const successful = responses.filter((response) => response.status === 201);
    const rejected = responses.filter((response) => response.status === 409);
    const capacity = await request(server)
      .get(`/v1/programs/${TEST_CONFIG.programId}/capacity`)
      .set('Authorization', authorization)
      .expect(200);

    const capacityBody: unknown = capacity.body;

    if (!isCapacitySnapshot(capacityBody)) {
      throw new TypeError('Invalid capacity response');
    }

    expect(successful).toHaveLength(16);
    expect(rejected).toHaveLength(4);
    expect(capacityBody.reserved).toBe('9600000.00');
    expect(capacityBody.available).toBe('400000.00');
  });

  it('applies a treasury snapshot once and preserves local operations after its watermark', async () => {
    await request(server)
      .post(`/v1/programs/${TEST_CONFIG.programId}/reservations`)
      .set('Authorization', authorization)
      .set('Idempotency-Key', 'reconciliation-reservation-0001')
      .send({ invoiceId: 'invoice-after-watermark', amount: '100.00', currency: 'USD' })
      .expect(201);

    const snapshot = {
      asOf: '2026-08-19T10:00:00.000Z',
      currency: 'USD' as const,
      eventId: 'treasury-reconciliation-0001',
      includedProgramVersion: '0',
      programId: TEST_CONFIG.programId,
      reservedAmount: '500.00',
      schemaVersion: 1 as const,
      sourceVersion: '1',
      totalLimit: '10000000.00',
    };
    const metadata = { topic: 'treasury.program-capacity.v1', partition: 0, offset: 0n };

    await expect(reconciliation.applySnapshot(snapshot, metadata)).resolves.toBe('applied');
    await expect(reconciliation.applySnapshot(snapshot, metadata)).resolves.toBe('duplicate');

    const capacity = await request(server)
      .get(`/v1/programs/${TEST_CONFIG.programId}/capacity`)
      .set('Authorization', authorization)
      .expect(200);
    const capacityBody: unknown = capacity.body;

    if (!isCapacitySnapshot(capacityBody)) {
      throw new TypeError('Invalid capacity response');
    }

    expect(capacityBody.reserved).toBe('600.00');
    expect(capacityBody.available).toBe('9999400.00');
  });
});
import { Server } from 'node:http';
