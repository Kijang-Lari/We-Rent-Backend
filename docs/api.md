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
which returns plain text.

## Authentication

No authentication is implemented. Every current endpoint is public and
read-only. An `Authorization` header sent by the frontend is ignored and does
not cause an error.

## Endpoint groups

| Group | Endpoint | Purpose |
|---|---|---|
| App | `GET /` | Default NestJS greeting (`Hello World!`). |
| Products | `GET /products?page=1&limit=20` | Product list, newest first, with `meta` pagination. `page` ≥ 1, `limit` 1–50; otherwise 400. |
| Products | `GET /products/:id` | Product details. 400 if `id` is not a UUID, 404 if not found. |
| Reviews | `GET /products/:productId/review-summary` | Review count for a product. 404 if the product does not exist. `fitSummary` is currently a placeholder (zeros and `overallFit: null`). |

Errors use the standard NestJS shape:

```json
{ "statusCode": 404, "message": "Product … was not found", "error": "Not Found" }
```

Database fields, the demo seed and migrations are described in
[`database.md`](./database.md).
