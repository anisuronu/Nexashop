# API

Business endpoints use the `/api/v1` prefix.

`GET /api/v1/health/database` is available in development. It returns HTTP 200 with `{"status":"ready"}` for a reachable replica set, or HTTP 503 when the database is unavailable or requires replica-set configuration.
