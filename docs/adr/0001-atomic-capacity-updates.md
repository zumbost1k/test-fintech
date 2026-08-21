# ADR 0001: Atomic program balance updates

## Decision

Use PostgreSQL as the source of truth and reserve capacity with a single conditional `UPDATE`:

```sql
UPDATE financing_programs
SET reserved_amount_minor = reserved_amount_minor + :amount,
    version = version + 1
WHERE id = :program_id
  AND total_limit_minor - reserved_amount_minor >= :amount;
```

Reservation, ledger, idempotency response, and outbox writes commit in the same transaction.

## Consequences

Concurrent requests cannot oversubscribe a program. A single hot program can become a row-level
contention point; sharded capacity buckets would be a later optimization only if measured load
requires it.
