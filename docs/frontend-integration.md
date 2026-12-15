# Frontend integration guide

How the Next.js frontend (Vercel) talks to this backend (Render). The full
endpoint reference lives in [`api.md`](./api.md); this guide covers what the
frontend needs to wire things up. Every statement here is based on the current
backend code.

## Base URLs

| Environment | Backend base URL | Frontend origin |
|---|---|---|
| Production | `https://we-rent-backend.onrender.com` | `https://we-rent-frontend-pi.vercel.app` |
| Local | `http://localhost:3001` | `http://localhost:3000` |

There is no `/api` prefix and no version segment: paths start at the root
(`/products`, not `/api/products`).

If the Render service is on the free plan, it sleeps when it is idle. The first
request after a quiet period can then take noticeably longer while the service
starts; show a loading state instead of treating a slow first response as an error.

## Environment variables

Frontend and backend variables live in different places. Do not mix them.

### Frontend (Vercel project settings, and `.env.local` for local dev)

| Variable | Example value | Notes |
|---|---|---|
| API base URL, e.g. `NEXT_PUBLIC_API_BASE_URL` | `https://we-rent-backend.onrender.com` | The variable name is chosen by the frontend team; use whatever the frontend code already reads. In Next.js, a variable read in the browser must start with `NEXT_PUBLIC_`. Locally: `http://localhost:3001`. |

No secret is needed: all current endpoints are public.

### Backend (Render service settings, and `.env` for local dev)

| Variable | Production value | Local value |
|---|---|---|
| `CORS_ORIGINS` | `https://we-rent-frontend-pi.vercel.app` | `http://localhost:3000` |
| `DATABASE_URL` | Supabase session pooler URL (secret, never shared) | Your own connection string |
| `PORT` | Set by Render automatically | `3001` |

See [`database.md`](./database.md) for the backend variables in detail.

## CORS

- The backend only allows the origins listed in `CORS_ORIGINS` (comma-separated,
  exact match, trailing slash ignored). Wildcards are not supported.
- **Vercel preview deployments** use different URLs, so their requests are
  blocked unless that exact URL is added to `CORS_ORIGINS` on Render.
- Credentials (cookies) are not enabled. Do not send requests with
  `credentials: 'include'`; it is not needed because there is no
  authentication.
- Server-side requests from Next.js (server components, route handlers) are not
  subject to CORS; only browser requests are.

## Endpoints

All endpoints are `GET`, public and read-only. An `Authorization` header, if
sent, is ignored.

| Method | Path | Returns |
|---|---|---|
| `GET` | `/` | Plain text `Hello World!` (health check) |
| `GET` | `/products?page=1&limit=20` | Product list with pagination |
| `GET` | `/products/:id` | Product details |
| `GET` | `/products/:productId/review-summary` | Review count and fit summary |
| `GET` | `/products/:productId/review-summary/events` | Server-Sent Events stream (see limitations) |

Swagger UI is available at `/docs` (OpenAPI JSON at `/docs-json`). The SSE
endpoint is listed there, but without a description or response schema.

### Product IDs

Product IDs are UUID strings. The six demo products use
`00000000-0000-4000-a000-000000000001` to `…000000000006`. Always take the ID
from `GET /products`; do not build IDs yourself.

- `GET /products/:id` returns **400** if the ID is not a valid UUID, **404** if
  no product has that ID.
- `GET /products/:productId/review-summary` does not validate the format: any
  unknown ID, valid UUID or not, returns **404**.

### `GET /products`

Query parameters:

| Parameter | Default | Allowed |
|---|---|---|
| `page` | `1` | Integer ≥ 1 |
| `limit` | `20` | Integer 1–50 |

Anything else returns **400**. Products are sorted newest first.

```json
{
  "data": [
    {
      "id": "00000000-0000-4000-a000-000000000002",
      "name": "Blush Pink Ruffle Kaftan",
      "rentalPrice": 300000,
      "rentalDurationDays": 4,
      "imageUrl": "https://images.unsplash.com/photo-1755483503819-697f5c6611ca?fm=jpg&q=80&w=1200&auto=format&fit=crop"
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 6, "totalPages": 1 }
}
```

`rentalPrice` is in rupiah for one rental period of `rentalDurationDays` days.
`name`, `rentalPrice`, `rentalDurationDays` and `imageUrl` can be `null`.

### `GET /products/:id`

Same fields as a list item, plus `description` (string or `null`) and
`createdAt` (ISO 8601 string):

```json
{
  "id": "00000000-0000-4000-a000-000000000002",
  "name": "Blush Pink Ruffle Kaftan",
  "description": "Demo product. Pink kaftan with an embellished yoke and ruffled edges.",
  "rentalPrice": 300000,
  "rentalDurationDays": 4,
  "imageUrl": "https://images.unsplash.com/photo-1755483503819-697f5c6611ca?fm=jpg&q=80&w=1200&auto=format&fit=crop",
  "createdAt": "2026-12-11T17:02:36.592Z"
}
```

### `GET /products/:productId/review-summary`

Response from production for demo product `…003`:

```json
{
  "productId": "00000000-0000-4000-a000-000000000003",
  "reviewCount": 7,
  "fitSummary": {
    "totalResponses": 6,
    "overallFit": "TRUE_TO_SIZE",
    "distribution": {
      "RUNS_SMALL": { "count": 1, "percentage": 16.67 },
      "TRUE_TO_SIZE": { "count": 4, "percentage": 66.67 },
      "RUNS_LARGE": { "count": 1, "percentage": 16.66 }
    }
  }
}
```

| Field | Type | Use in the UI |
|---|---|---|
| `productId` | string | The requested product ID. |
| `reviewCount` | integer | "Number of reviews". Includes reviews without fit feedback. |
| `fitSummary.totalResponses` | integer | Reviews with fit feedback. Can be lower than `reviewCount`. |
| `fitSummary.overallFit` | `"RUNS_SMALL"` \| `"TRUE_TO_SIZE"` \| `"RUNS_LARGE"` \| `"MIXED"` \| `null` | The overall fit label. `MIXED` = tie for the highest count. `null` = no fit feedback: show the customer-support call to action. |
| `fitSummary.distribution.<OPTION>` | `{ count: integer, percentage: number }` | Always contains all three options. Percentages have at most two decimals and add up to exactly 100 when `totalResponses > 0`; all are `0` otherwise. |

JSON numbers drop trailing zeros (`40`, not `40.00`), so format percentages for
display in the frontend. The rounding rules and more examples are in
[`api.md`](./api.md#review-summary).

## Keeping the review summary fresh

### Recommended: polling every 10 seconds

Fetch `GET /products/:productId/review-summary` when the Product Detail Page
opens, then again every **10 seconds** while the page is visible. Stop polling
when the page is hidden or unmounted. This works today and does not depend on
the SSE limitations below.

### SSE endpoint: connects, but sends no events yet

`GET /products/:productId/review-summary/events` returns a `text/event-stream`
that a browser can open with `EventSource`. An event contains at least these
lines:

```
event: review-summary.updated
data: {"productId":"00000000-0000-4000-a000-000000000003"}
```

The event only says that the summary changed. The frontend must then fetch
`GET /products/:productId/review-summary` again; the event does not contain the
new summary.

Current limitations, from the backend code:

- **No events are sent in production.** The backend never calls the method
  that publishes events, and it has no endpoint that creates reviews. A
  connection opens and stays silent.
- **Named event.** The event type is `review-summary.updated`, so
  `EventSource.onmessage` does not receive it; use
  `addEventListener('review-summary.updated', ...)`.
- **No heartbeat.** The server sends nothing while idle, so a proxy may close a
  quiet connection. `EventSource` reconnects automatically, but events sent
  while it is disconnected are lost (there is no replay or `Last-Event-ID`
  support).
- **One instance only.** Subscribers are kept in memory, so events only reach
  clients connected to the same server instance.
- **No ID check.** The stream accepts any `productId`, including IDs that do not
  exist, and never returns 404.

Until these are resolved, use polling. If SSE is wired up later, keep polling as
the fallback.

## Errors

Errors use the standard NestJS shape:

```json
{ "statusCode": 404, "message": "Product 00000000-0000-4000-a000-000000000099 was not found", "error": "Not Found" }
```

| Status | When |
|---|---|
| `400` | Invalid `page`/`limit`, or `GET /products/:id` with an ID that is not a UUID. |
| `404` | Product not found (`/products/:id` and `/review-summary`). |
| `5xx` | Server or database problem. Retry later; the first request after the service sleeps can also be slow. |
