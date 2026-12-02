# Architecture

One Next.js App Router application serves the storefront and a separate admin layout. Route Handlers under /api/v1 will call shared domain services and MongoDB models. Admin permissions will be checked by server-side services. Existing Admin, storefront and Express folders are workflow references.

The storefront shell and development database connection run independently. Mongoose opens its connection when a server operation needs it. See the adapted guide for the technology decisions.

Better Auth handles password hashing, database-backed sessions, cookies and authentication rate limits. The server reads the current role before rendering the admin overview. The terminal-only administrator bootstrap creates a fresh user with the admin role. Public registration defaults to the customer role.

Catalogue pages use shared server queries. Admin forms use Next.js Server Actions that repeat the role check and validate inputs with Zod. Sharp normalizes images before they are stored in MongoDB. This makes the local catalogue usable with the existing development database. Cloudinary remains a deployment integration.

The storefront searches active products and applies size, colour and stock filters to the same variant. Shopping Server Actions resolve the owner from the session or guest cookie and validate quantities against available stock. A cart records purchase intent.

Checkout requires an account, recomputes prices and delivery fees, and uses an atomic stock guard when reserving items. An idempotency key protects retries. Customer order reads are scoped by account. Admin fulfilment, cancellations and return reviews repeat authorization on the server. COD collection and refunds are confirmed by staff.

Discovery reads active catalogue products, published campaigns and aggregated delivered sales. Outfit rules run in priority order and require available variants. Adding an outfit uses a single cart transaction. Campaign banner replacement uses the same image normalization and transactional storage as product photos.

The bestseller ranking uses net units retained by customers. Trending uses a rolling seven-day delivery window. Product pairs use the count of delivered orders in which both products still have a positive retained quantity. Two or more deliveries qualify as frequently bought together.

Local visual search compares versioned image descriptors in batches across active products and checks availability before rendering. The matcher ranks by colour, spatial palette and texture. A semantic image model and standalone vector service are possible later extensions. The shopping assistant uses a deterministic intent dispatcher over existing catalogue, outfit, campaign and budget queries.
