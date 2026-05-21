# GCP Secret Manager — tenant integration keys

**Backend:** `INTEGRATION_SECRET_BACKEND=gcp_secret_manager` (default, H2).

## Validate-on-save

1. Operator pastes API key in Askable Admin (**H8**).
2. App calls vendor read-only ping (`validateConnectionSecret`) — **no SM write on failure**.
3. On success: `addSecretVersion` → update `IntegrationConnection.secretResourceName` / `secretVersion` + `keyFingerprintSuffix` (masked UI only).

## Rotation (Replace key)

1. Admin → connection → **Replace key**.
2. Same validate-on-save path via `rotateValidatedSecret`.
3. Prior SM versions remain for audit; runner uses latest pinned `secretVersion`.
4. Drain in-flight jobs if vendor invalidates old key immediately.

## Soft delete

1. Admin confirms **Soft delete**.
2. DB `status=SOFT_DELETED`, `deletedAt` set.
3. Runner / credentials service **fail closed** — `IntegrationConnectionInactiveError` before `accessSecret`.
4. SM payloads retained per compliance; destroy versions only via controlled ops (not automated in Phase 1).

## Environment

| Variable | Purpose |
|----------|---------|
| `INTEGRATION_GCP_PROJECT_ID` | Project for new secrets |
| ADC / workload identity | Worker + Admin runtime auth |

## Failure signals

| Symptom | Likely cause |
|---------|----------------|
| Spike in `INTEGRATION_AUTH_ERROR` / `401` | Bad or revoked key; scope mismatch |
| `INTEGRATION_CONNECTION_INACTIVE` after delete | Expected — connection soft-deleted |
| Validate fails at save | Scoping panel permissions insufficient |
