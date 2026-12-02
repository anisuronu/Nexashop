# Database

The server connects to MongoDB through Mongoose using `MONGODB_URI`. The loopback-only development replica set supports transactions and keeps data under `.local-mongo/`. Use a separate managed replica set and credentials for deployment. Data models, indexes and migrations will be documented as they are implemented.
