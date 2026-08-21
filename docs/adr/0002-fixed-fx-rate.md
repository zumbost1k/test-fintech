# ADR 0002: Fix FX at reservation time

## Decision

Persist original money, converted program money, rate identifier, and 12-decimal fixed-point rate.
Every release uses the stored rate. Partial releases calculate the cumulative converted release and
subtract the already released program amount.

## Consequences

Capacity does not drift when market rates change or when multiple rounded partial releases occur.
FX rate ingestion itself remains behind an interface and can later be replaced by a market-data
provider.
