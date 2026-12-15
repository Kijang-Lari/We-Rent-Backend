# API

## Swagger

With the app running (`npm run start:dev`):

- Swagger UI: `http://localhost:<PORT>/docs`
- OpenAPI JSON: `http://localhost:<PORT>/docs-json`

`<PORT>` is the `PORT` value from `.env`; the app uses `3000` if it is not set.
Swagger is generated from the controllers' decorators, so it changes with the
code. Update the decorators when an endpoint changes.

## Base URL

There is no global prefix or version segment. Paths start at the root, for
example `http://localhost:<PORT>/products`. Responses are JSON, except `GET /`,
which returns plain text, and the SSE stream.

Production and frontend setup (base URLs, CORS, polling) are described in
[`frontend-integration.md`](./frontend-integration.md).

## Authentication

No authentication is implemented. All endpoints are public, including the
review write endpoints. An `Authorization` header sent by the frontend is
ignored and does not cause an error.

## Endpoint groups

| Group | Endpoint | Purpose |
|---|---|---|
| App | `GET /` | Default NestJS greeting (`Hello World!`). |
| Products | `GET /products?page=1&limit=20` | Product list, newest first, with `meta` pagination. `page` ≥ 1, `limit` 1–50; otherwise 400. |
| Products | `GET /products/:id` | Product details. 400 if `id` is not a UUID, 404 if not found. |
| Reviews | `GET /products/:productId/review-summary` | Review count and overall fit summary for a product (see [Review summary](#review-summary)). 404 if the product does not exist. |
| Reviews | `GET /products/:productId/review-summary/events` | Server-Sent Events stream for review-summary updates (see [Live review summary events](#live-review-summary-events)). |
| Reviews | `POST /products/:productId/reviews` | Create a review and publish a summary update event. 400 for invalid input; 404 if the product does not exist. |
| Reviews | `PATCH /products/:productId/reviews/:reviewId` | Update a review's fit feedback and publish an event if it changes. 400 for invalid input; 404 if the review does not belong to the product. |


Errors use the standard NestJS shape:

```json
{ "statusCode": 404, "message": "Product … was not found", "error": "Not Found" }
```

## Review summary

`GET /products/:productId/review-summary` returns the data for the Product
Detail Page's number of reviews and overall fitting sections. It is public and
read-only. Rating and review text belong to Team 2 and are not part of this
response.

| Status | When |
|---|---|
| `200` | The product exists (also when it has no reviews). |
| `404` | No product with this ID. |

### Response fields

| Field | Type | Meaning |
|---|---|---|
| `productId` | string | The requested product ID. |
| `reviewCount` | integer | All reviews of the product, **including** reviews without fit feedback. |
| `fitSummary.totalResponses` | integer | Reviews **with** fit feedback (`RUNS_SMALL`, `TRUE_TO_SIZE` or `RUNS_LARGE`). Can be lower than `reviewCount`. |
| `fitSummary.distribution.<OPTION>.count` | integer | Reviews that chose this option. |
| `fitSummary.distribution.<OPTION>.percentage` | number | `count` as a share of `totalResponses`, in percent with at most two decimals. |
| `fitSummary.overallFit` | `RUNS_SMALL` \| `TRUE_TO_SIZE` \| `RUNS_LARGE` \| `MIXED` \| `null` | The overall fit (see below). |

`distribution` always contains all three options, in the order `RUNS_SMALL`,
`TRUE_TO_SIZE`, `RUNS_LARGE`. The keys match the Prisma `FitFeedback` enum.

### Reviews without fit feedback

A review's `fitFeedback` may be `null`. Such a review counts in `reviewCount`,
but not in `totalResponses`, the counts, the percentages or `overallFit`.

### Percentages: two decimals, always 100.00 in total

When `totalResponses > 0`, the three percentages add up to exactly `100.00`.
They are calculated in whole units of 0.01 % (largest-remainder method):

1. Each option gets `floor(count × 10000 / totalResponses)` units of 0.01 %.
2. The units still missing to reach 10000 (100.00 %) are given out one at a
   time, to the options with the largest remainder of that division first.
3. **Tie-break:** when remainders are equal, the order is `RUNS_SMALL`, then
   `TRUE_TO_SIZE`, then `RUNS_LARGE`.

The calculation uses integers only, so the same counts always give the same
percentages, independent of the order of the reviews. An option with
`count: 0` always gets `0`. Each percentage is less than 0.01 away from the
exact share.

Examples:

| Counts (S / T / L) | Exact shares | Result |
|---|---|---|
| 1 / 4 / 1 | 16.666… / 66.666… / 16.666… | 16.67 / 66.67 / 16.66 |
| 1 / 1 / 1 | 33.333… each | 33.34 / 33.33 / 33.33 |
| 2 / 3 / 2 | 28.571… / 42.857… / 28.571… | 28.57 / 42.86 / 28.57 |
| 3 / 1 / 1 | 60 / 20 / 20 | 60 / 20 / 20 |

When `totalResponses` is 0, every count and percentage is `0`.

### Overall fit

- The option with the highest `count` is the `overallFit`.
- When two or three options share the highest count, `overallFit` is `MIXED`.
- When `totalResponses` is 0, `overallFit` is `null`. The frontend shows the
  customer-support call to action in that case.

### Examples

Product with a clear result (demo product `…003`: 7 reviews, one without fit
feedback):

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

Tie between two options (demo product `…005`):

```json
{
  "productId": "00000000-0000-4000-a000-000000000005",
  "reviewCount": 6,
  "fitSummary": {
    "totalResponses": 5,
    "overallFit": "MIXED",
    "distribution": {
      "RUNS_SMALL": { "count": 2, "percentage": 40 },
      "TRUE_TO_SIZE": { "count": 2, "percentage": 40 },
      "RUNS_LARGE": { "count": 1, "percentage": 20 }
    }
  }
}
```

Reviews, but none with fit feedback (demo product `…006`). A product without
any reviews returns the same `fitSummary` with `reviewCount: 0`:

```json
{
  "productId": "00000000-0000-4000-a000-000000000006",
  "reviewCount": 3,
  "fitSummary": {
    "totalResponses": 0,
    "overallFit": null,
    "distribution": {
      "RUNS_SMALL": { "count": 0, "percentage": 0 },
      "TRUE_TO_SIZE": { "count": 0, "percentage": 0 },
      "RUNS_LARGE": { "count": 0, "percentage": 0 }
    }
  }
}
```

JSON numbers have no fixed number of decimals: `40` and `40.00` are the same
value. Format percentages for display in the frontend.

## Live review summary events

Connect to `GET /products/:productId/review-summary/events` with
`Accept: text/event-stream`. When an update is published, the server sends an
event named `review-summary.updated` with `{ "productId": "<productId>" }` as
its data. Clients can then request
`GET /products/:productId/review-summary` to retrieve the latest summary.

The stream is live-only: events published while a client is disconnected (or
before it subscribes) are not replayed. The `ReviewEventsService` is exported by
`ReviewsModule`; a future review write handler should call
`publish(productId)` after its database write succeeds. The review write
endpoints below publish this event after successful changes.

## Writing reviews

Review writes are public because authentication is not implemented. Both
write endpoints accept a JSON body with a required `fitFeedback` field:

```json
{ "fitFeedback": "TRUE_TO_SIZE" }
```

The value must be `RUNS_SMALL`, `TRUE_TO_SIZE`, `RUNS_LARGE`, or `null`. Use
`null` to create a review without fit feedback or clear it in a patch. Unknown
body fields are rejected.

- `POST /products/:productId/reviews` creates a review and returns its `id`,
  `productId`, `fitFeedback` and `createdAt` with status `201`.
- `PATCH /products/:productId/reviews/:reviewId` updates the fit feedback and
  returns the review with status `200`. The review must belong to the product
  in the URL.

The server publishes `review-summary.updated` only after a successful create
or an actual fit-feedback change. A patch with the existing value does not
publish an event. Clients should refetch the review summary after receiving the
event.

Database fields, the demo seed and migrations are described in
[`database.md`](./database.md).
