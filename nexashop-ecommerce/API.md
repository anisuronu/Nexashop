# API

Business endpoints use the `/api/v1` prefix.

`GET /api/v1/health/database` is available in development. It returns HTTP 200 with `{"status":"ready"}` for a reachable replica set, or HTTP 503 when the database is unavailable or requires replica-set configuration.

The Better Auth handler is mounted at `/api/v1/auth`. The account screens use `POST /sign-up/email`, `POST /sign-in/email` and `POST /sign-out` under that prefix. `GET /get-session` reads the session associated with the request cookie. Requests to protected pages are checked on the server.
