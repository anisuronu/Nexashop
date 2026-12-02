# API

Business endpoints use the `/api/v1` prefix.

`GET /api/v1/health/database` is available in development. It returns HTTP 200 with `{"status":"ready"}` for a reachable replica set, or HTTP 503 when the database is unavailable or requires replica-set configuration.

`GET /api/v1/health/ready` is the hosting readiness probe. It reports HTTP 200 when Next.js reaches a writable MongoDB replica set. It returns HTTP 503 with a generic status during a database failure, and responses are uncached.

The Better Auth handler is mounted at `/api/v1/auth`. The account screens use `POST /sign-up/email`, `POST /sign-in/email` and `POST /sign-out` under that prefix. `GET /get-session` reads the session associated with the request cookie. Requests to protected pages are checked on the server.

`GET /api/v1/product-images/:id` streams a normalized WebP. Active product images are public. An administrator session is required for draft and archived product images. Category edits, product edits and inventory adjustments use authenticated Server Actions.

`/products` accepts `q`, `category`, `collection`, `size`, `color`, `stock=1`, `sort` and `page` as query parameters. Cart and wishlist changes use Server Actions that derive the owner from the current request. Clients send IDs and quantities, and the server reads prices from the catalogue.

The checkout, order cancellation, status change and return forms use authenticated Server Actions. Checkout takes delivery details, an expected quote fingerprint and a retry key. The server computes the total and redirects to `/orders/:id` after a successful transaction. `/admin/orders` accepts fulfilment `status`, `returns=1` for pending reviews and `page`.

`GET /api/v1/admin/sales.csv` exports the selected aggregate ranking to an administrator. Its filters are `from`, `to`, `category` and `limit` (10, 20 or 50). Dates use Dhaka time. Scheduled collection banners use the existing image route and are public during their publication window.
