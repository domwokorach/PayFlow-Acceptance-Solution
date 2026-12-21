# API

Entry point to the PayFlow REST API. This page covers authentication, conventions and worked examples; the complete field-by-field reference stays in [docs/api-reference.md](docs/api-reference.md) so it is not duplicated here. Architecture context: [ARCHITECTURE.md](ARCHITECTURE.md).

> **Sandbox.** Amounts are fictitious. Never send real card data: the API accepts none.

## Base URLs

| Environment | Base URL | Notes |
|---|---|---|
| Backend, local Docker Compose | `http://localhost:8081/api/v1` | Needs an API key |
| Dashboard proxy, local | `http://localhost:3000/api/<path>` (no `v1`) | Browser-facing; adds the key for you |
| Dashboard proxy, live demo | `https://pay-flow-acceptance-solution.vercel.app/api/<path>` | Needs a dashboard session; the demo session is read-only |
| Hosted backend | `https://<api-host>/api/v1` | The Render address is not published here; it is not meant to be called from browsers |

The examples below use the backend directly. Replace `$PAYFLOW_API_KEY` with your own key; for local Compose the documented placeholder is `local-only-change-me` (localhost only, never anywhere else).

## Authentication

Every `/api/v1/**` request needs a per-merchant API key:

| Header | Accepted |
|---|---|
| `X-Api-Key: <key>` | Preferred |
| `X-Demo-Api-Key: <key>` | Legacy name |
| `Authorization: Bearer <key>` | Yes |

- The key identifies the merchant. All data is scoped to it; you cannot select another merchant.
- Missing or revoked key: `401 {"error":"Unauthorized"}`.
- A **read-only** key (used by the public demo) can use GET, HEAD and OPTIONS only. Any write returns `403 {"error":"This API key is read-only"}`.
- Never put a key in browser code or a `NEXT_PUBLIC_` variable. See [SECURITY.md](SECURITY.md).

## Idempotency

`POST /payments`, `POST /payments/{id}/capture` and `POST /payments/{id}/refunds` **require** an `Idempotency-Key` header: 8–128 characters from letters, digits, `-` and `_`. Generate a new unique value per logical operation (a UUID works) and reuse it only to retry that same operation.

| Situation | Result |
|---|---|
| First request with the key | Executed once |
| Same key, same body | No second side effect; returns the current state of the payment |
| Same key, different body | `409 Idempotency-Key already used for another request` |
| Missing or malformed key | `400` |

Keys are scoped per merchant. Concurrent duplicates are serialised in PostgreSQL, so exactly one executes.

## Payment authorisation

```bash
curl -s -X POST http://localhost:8081/api/v1/payments \
  -H 'Content-Type: application/json' \
  -H "X-Api-Key: $PAYFLOW_API_KEY" \
  -H 'Idempotency-Key: order_1001_authorise' \
  -d '{"amountMinor":12500,"currency":"GBP","provider":"SIMULATED"}'
```

`201 Created`. Illustrative response (identifiers and timestamps will differ):

```json
{
  "id": "3f1c1c9e-0b0e-4a63-9d1d-6b4a2f7e9a11",
  "merchantId": "demo_merchant",
  "amountMinor": 12500,
  "currency": "GBP",
  "status": "AUTHORIZED",
  "refundedAmountMinor": 0,
  "provider": "SIMULATED",
  "createdAt": "2026-12-21T13:44:00Z",
  "providerStatus": null
}
```

- `amountMinor` is an integer in minor units (12500 = £125.00), above 0 and at most 100,000,000.
- `provider` is `SIMULATED` (default) or `VISA_SANDBOX`. `"simulateDecline": true` forces a simulated decline (`DECLINED`).
- `VISA_SANDBOX` returns `503 Visa sandbox not configured` unless the backend has sandbox credentials. The Visa path may also return `PENDING_AUTHORIZATION` or `REVIEW_REQUIRED`.

## Capture

```bash
curl -s -X POST "http://localhost:8081/api/v1/payments/$PAYMENT_ID/capture" \
  -H "X-Api-Key: $PAYFLOW_API_KEY" -H 'Idempotency-Key: order_1001_capture'
```

`200 OK` with the payment, now `CAPTURED`. Only an `AUTHORIZED` payment can be captured, and only for the full amount; otherwise `409`. A balanced ledger journal is written in the same transaction.

## Refunds

```bash
curl -s -X POST "http://localhost:8081/api/v1/payments/$PAYMENT_ID/refunds" \
  -H 'Content-Type: application/json' -H "X-Api-Key: $PAYFLOW_API_KEY" \
  -H 'Idempotency-Key: order_1001_refund_1' \
  -d '{"amountMinor":2500}'
```

`201 Created`:

```json
{ "id": "a8d2…", "paymentId": "3f1c1c9e-0b0e-4a63-9d1d-6b4a2f7e9a11", "amountMinor": 2500,
  "createdAt": "2026-12-21T14:02:00Z", "status": "COMPLETED" }
```

The payment becomes `PARTIALLY_REFUNDED`, or `REFUNDED` when the full captured amount is returned. Refunding an uncaptured payment, or more than the remaining captured amount, returns `409`.

## Other payment endpoints

| Method and path | Purpose |
|---|---|
| `GET /payments?q=&status=` | List the merchant's payments |
| `GET /payments/{id}` | One payment |
| `POST /payments/{id}/reconcile` | Read-only status lookup for a pending Visa sandbox capture or refund. Never resubmits it |

## Merchant endpoints

```bash
curl -s http://localhost:8081/api/v1/merchants -H "X-Api-Key: $PAYFLOW_API_KEY"

curl -s -X PATCH http://localhost:8081/api/v1/merchants/demo_merchant \
  -H 'Content-Type: application/json' -H "X-Api-Key: $PAYFLOW_API_KEY" \
  -d '{"displayName":"Acme Demo Store","contactEmail":"ops@example.com"}'
```

`PATCH` is a partial update: absent or `null` fields are unchanged and an empty string clears an optional field. There is no create or delete endpoint; merchants and keys are registered at backend start-up.

## Dashboard analytics

```bash
curl -s "http://localhost:8081/api/v1/dashboard/summary?days=30" -H "X-Api-Key: $PAYFLOW_API_KEY"
```

`days` is `0` (all), `7` or `30`. The response carries totals, the previous comparison window, a daily series, status counts and per-provider health (`HEALTHY`, `DEGRADED`, `IDLE`, `NOT_CONFIGURED`). Aggregates are calculated in PostgreSQL.

## Reconciliation

```bash
curl -s http://localhost:8081/api/v1/reconciliation -H "X-Api-Key: $PAYFLOW_API_KEY"
```

Returns `paymentsChecked`, `journals`, `unbalancedJournals`, `awaiting[]` (items awaiting the provider or review, with a suggested action) and `discrepancies[]`. A healthy ledger reports `unbalancedJournals: 0` and an empty `discrepancies` list.

## Events

`GET /events/stream` is a Server-Sent Events stream scoped to the key's merchant. Resume with the `Last-Event-ID` header or `?lastEventId=`. Event types: `PAYMENT_STATUS_CHANGED` and `MERCHANT_UPDATED`. Heartbeats every 15 seconds.

## Health checks

| Endpoint | Auth | Expected |
|---|---|---|
| `GET /actuator/health` (backend) | none | `200 {"status":"UP"}`; component details are hidden |
| `GET /api/health` (dashboard) | none | `200 {"status":"ok","web":"up","api":"up"}`; `503` when degraded or misconfigured |

```bash
curl -i http://localhost:8081/actuator/health
curl -i http://localhost:3000/api/health
```

## HTTP status codes

| Status | Meaning |
|---|---|
| 200, 201 | Success; `201` for created payments and refunds |
| 400 | Invalid fields, malformed body, missing or malformed header, unsupported currency, bad `days` |
| 401 | Missing, invalid or revoked API key (backend); no session (dashboard proxy) |
| 403 | Read-only key attempted a write; cross-origin mutation through the proxy |
| 404 | Payment, refund or merchant not found, or not yours |
| 409 | Idempotency conflict, wrong payment state, over-refund |
| 413, 414 | Request or URL too large (proxy) |
| 502 | Visa status lookup failed; proxy cannot reach or authenticate to the API |
| 503 | Visa sandbox not configured; dashboard not configured |
| 504 | Proxy timed out waiting for the API (often a cold start) |

## Error handling

Backend errors use one shape:

```json
{ "error": "Invalid request fields", "fields": { "amountMinor": "must be greater than 0" } }
```

`fields` appears only for validation errors. Clients should:

- retry **network failures and 5xx** for writes with the **same** `Idempotency-Key`;
- never retry a `4xx` without changing the request;
- treat `REVIEW_REQUIRED` as needing review, not as failure to retry; use `POST …/reconcile` or the Reconciliation page;
- expect a possible one-minute delay on the first request to the free-tier hosted API.

The proxy hides upstream 5xx bodies; see the proxy status table in [docs/api-reference.md](docs/api-reference.md#error-shape).
