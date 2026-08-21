# Assumptions and trade-offs

1. A program has one immutable currency while it has outstanding reservations.
2. Money enters and leaves the API as decimal strings and is stored as integer minor units.
3. The FX rate is fixed at reservation time. Partial release is calculated cumulatively using the
   same rate; the final release closes the exact stored program amount.
4. Reserve/release and `GET capacity` are strongly consistent against PostgreSQL primary.
5. Treasury delivery is eventually consistent and at least once. `sourceVersion` is monotonic per
   program and `includedProgramVersion` is the latest local operation included in the snapshot.
6. If a treasury limit is reduced below the reconciled reserved amount, negative availability is
   visible and new reservations are rejected; financial history is not silently discarded.
7. One Kafka message contains a full snapshot for one program. A bulk upstream message should be
   split into program-keyed messages before this consumer to preserve bounded transactions.
8. Business endpoints require JWT. Minimal liveness/readiness and Prometheus endpoints are left
   unauthenticated for orchestrator access and must be network-restricted in production.
9. Redis rate limiting fails open because Redis availability must not block repayment/release.
10. Local JWT uses HS256 for reproducibility. Production should validate asymmetric tokens from an
    OAuth2 issuer through JWKS and rotate secrets externally.
