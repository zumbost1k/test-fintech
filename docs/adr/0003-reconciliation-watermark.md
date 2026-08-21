# ADR 0003: Reconcile with a local-operation watermark

## Decision

Treasury snapshots include a monotonic `sourceVersion` and `includedProgramVersion`. Applying a
snapshot sets the treasury base and then adds API ledger deltas whose program version is greater
than the included watermark. The event ID and Kafka position are stored transactionally.

## Consequences

Delayed snapshots do not overwrite reservations accepted after the snapshot cut. Exact
reconciliation is impossible without a shared watermark; if upstream cannot provide it, the
contract must explicitly switch to authoritative replacement semantics.
