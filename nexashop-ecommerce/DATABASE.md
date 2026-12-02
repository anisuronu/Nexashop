# Database

The server connects to MongoDB through Mongoose using `MONGODB_URI`. The loopback-only development replica set supports transactions and keeps data under `.local-mongo/`. Use a separate managed replica set and credentials for deployment. Data models, indexes and migrations will be documented as they are implemented.

Better Auth uses the same MongoDB client through its transactional adapter. It owns the `user`, `account`, `session` and `rateLimit` collections. The adapter creates auth indexes, including unique email and session token indexes. Each user has either the `customer` or `admin` role.
