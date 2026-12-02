# Architecture

One Next.js App Router application serves the storefront and a separate admin layout. Route Handlers under /api/v1 will call shared domain services and MongoDB models. Admin permissions will be checked by server-side services. Existing Admin, storefront and Express folders are workflow references.

The storefront shell and development database connection run independently. Mongoose opens its connection when a server operation needs it. See the adapted guide for the technology decisions.
