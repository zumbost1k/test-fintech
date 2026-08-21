import type { MigrationInterface, QueryRunner } from 'typeorm';

import { readUuid } from '@/config/environment.readers';

export class InitialSchema1724000000000 implements MigrationInterface {
  name = 'InitialSchema1724000000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TYPE reservation_status_enum AS ENUM ('ACTIVE', 'PARTIALLY_RELEASED', 'RELEASED');
      CREATE TYPE ledger_entry_type_enum AS ENUM ('RECONCILIATION', 'RELEASE', 'RESERVATION');
      CREATE TYPE ledger_entry_source_enum AS ENUM ('API', 'TREASURY');
      CREATE TYPE idempotency_operation_enum AS ENUM ('RELEASE', 'RESERVATION');
      CREATE TYPE idempotency_status_enum AS ENUM ('COMPLETED', 'PENDING');
      CREATE TYPE outbox_event_type_enum AS ENUM (
        'invoice.released.v1',
        'invoice.reserved.v1',
        'program.reconciled.v1'
      );

      CREATE TABLE financing_programs (
        id uuid PRIMARY KEY,
        currency varchar(3) NOT NULL,
        total_limit_minor bigint NOT NULL,
        reserved_amount_minor bigint NOT NULL DEFAULT 0,
        version bigint NOT NULL DEFAULT 0,
        last_treasury_version bigint NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT CHK_program_limit_non_negative CHECK (total_limit_minor >= 0),
        CONSTRAINT CHK_program_reserved_non_negative CHECK (reserved_amount_minor >= 0)
      );

      CREATE TABLE invoice_reservations (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        program_id uuid NOT NULL REFERENCES financing_programs(id),
        invoice_id varchar(128) NOT NULL,
        original_currency varchar(3) NOT NULL,
        original_amount_minor bigint NOT NULL,
        released_original_amount_minor bigint NOT NULL DEFAULT 0,
        program_currency varchar(3) NOT NULL,
        program_amount_minor bigint NOT NULL,
        released_program_amount_minor bigint NOT NULL DEFAULT 0,
        fx_rate_id varchar(128) NOT NULL,
        fx_rate numeric(30, 12) NOT NULL,
        status reservation_status_enum NOT NULL,
        created_by varchar(128) NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT UQ_reservation_program_invoice UNIQUE (program_id, invoice_id),
        CONSTRAINT CHK_reservation_release_bounds CHECK (
          released_original_amount_minor >= 0
          AND released_original_amount_minor <= original_amount_minor
          AND released_program_amount_minor >= 0
          AND released_program_amount_minor <= program_amount_minor
        )
      );
      CREATE INDEX IDX_reservation_program_status ON invoice_reservations(program_id, status);

      CREATE TABLE capacity_ledger (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        program_id uuid NOT NULL REFERENCES financing_programs(id),
        reservation_id uuid NULL REFERENCES invoice_reservations(id),
        type ledger_entry_type_enum NOT NULL,
        source ledger_entry_source_enum NOT NULL,
        amount_minor bigint NOT NULL,
        currency varchar(3) NOT NULL,
        program_version bigint NOT NULL,
        actor_id varchar(128) NULL,
        metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
        created_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE INDEX IDX_ledger_program_version ON capacity_ledger(program_id, program_version);
      CREATE INDEX IDX_ledger_reservation ON capacity_ledger(reservation_id);

      CREATE TABLE idempotency_records (
        idempotency_key varchar(128) NOT NULL,
        operation idempotency_operation_enum NOT NULL,
        request_hash char(64) NOT NULL,
        status idempotency_status_enum NOT NULL,
        response_status smallint NULL,
        response_body jsonb NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        PRIMARY KEY (idempotency_key, operation)
      );

      CREATE TABLE fx_rates (
        id varchar(128) PRIMARY KEY,
        base_currency varchar(3) NOT NULL,
        quote_currency varchar(3) NOT NULL,
        rate numeric(30, 12) NOT NULL,
        effective_at timestamptz NOT NULL,
        source varchar(64) NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT CHK_fx_rate_positive CHECK (rate > 0)
      );
      CREATE INDEX IDX_fx_pair_effective
        ON fx_rates(base_currency, quote_currency, effective_at DESC);

      CREATE TABLE processed_kafka_events (
        event_id varchar(128) PRIMARY KEY,
        topic varchar(255) NOT NULL,
        partition integer NOT NULL,
        message_offset bigint NOT NULL,
        source_version bigint NOT NULL,
        processed_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT UQ_processed_event_topic_position UNIQUE (topic, partition, message_offset)
      );

      CREATE TABLE reconciliation_runs (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        event_id varchar(128) NOT NULL,
        program_id uuid NOT NULL REFERENCES financing_programs(id),
        source_version bigint NOT NULL,
        included_program_version bigint NOT NULL,
        previous_reserved_minor bigint NOT NULL,
        reconciled_reserved_minor bigint NOT NULL,
        local_delta_minor bigint NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now()
      );

      CREATE TABLE outbox_events (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        aggregate_id varchar(128) NOT NULL,
        event_type outbox_event_type_enum NOT NULL,
        payload jsonb NOT NULL,
        attempts integer NOT NULL DEFAULT 0,
        published_at timestamptz NULL,
        created_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE INDEX IDX_outbox_unpublished ON outbox_events(published_at, created_at);

      INSERT INTO fx_rates (id, base_currency, quote_currency, rate, effective_at, source)
      VALUES
        ('seed-eur-usd', 'EUR', 'USD', 1.100000000000, '2020-01-01T00:00:00Z', 'LOCAL_SEED'),
        ('seed-gbp-usd', 'GBP', 'USD', 1.270000000000, '2020-01-01T00:00:00Z', 'LOCAL_SEED'),
        ('seed-pln-usd', 'PLN', 'USD', 0.250000000000, '2020-01-01T00:00:00Z', 'LOCAL_SEED');
    `);
    await queryRunner.query(
      `
        INSERT INTO financing_programs (
          id,
          currency,
          total_limit_minor,
          reserved_amount_minor,
          version
        ) VALUES ($1, 'USD', 1000000000, 0, 0)
      `,
      [readUuid(process.env, 'DEFAULT_PROGRAM_ID')],
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP TABLE IF EXISTS outbox_events;
      DROP TABLE IF EXISTS reconciliation_runs;
      DROP TABLE IF EXISTS processed_kafka_events;
      DROP TABLE IF EXISTS fx_rates;
      DROP TABLE IF EXISTS idempotency_records;
      DROP TABLE IF EXISTS capacity_ledger;
      DROP TABLE IF EXISTS invoice_reservations;
      DROP TABLE IF EXISTS financing_programs;
      DROP TYPE IF EXISTS outbox_event_type_enum;
      DROP TYPE IF EXISTS idempotency_status_enum;
      DROP TYPE IF EXISTS idempotency_operation_enum;
      DROP TYPE IF EXISTS ledger_entry_source_enum;
      DROP TYPE IF EXISTS ledger_entry_type_enum;
      DROP TYPE IF EXISTS reservation_status_enum;
    `);
  }
}
