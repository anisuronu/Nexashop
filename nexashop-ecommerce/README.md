# Nexashop

A fashion storefront and admin application for Bangladesh. The first local milestone previews the storefront foundation.

## Run locally

Use Node.js 24 and npm from this directory.

```sh
npm ci
npm run dev
```

Open http://localhost:3000 or the local URL printed by Next.js.

Run `npm run lint`, `npm run typecheck` and `npm run build` to check changes. See [PROJECT_PLAN.md](PROJECT_PLAN.md) for review milestones.

## Development database

Copy `.env.example` to `.env.local`. Run `npm run db:dev` in a separate terminal before starting Next.js. The first run downloads the MongoDB server binary. The local replica set binds to loopback on port 27028 and stores its files in the ignored `.local-mongo/` directory. Check readiness at [the development database endpoint](http://127.0.0.1:3000/api/v1/health/database).

If you already have a compatible MongoDB server binary, set `MONGOMS_SYSTEM_BINARY` to its absolute path in the database terminal before running `npm run db:dev`.

## Local accounts and admin access

Set `BETTER_AUTH_URL` in `.env.local` to the exact origin you use to open Next.js. Generate a random authentication secret with `node -p "require('node:crypto').randomBytes(32).toString('hex')"` and put it in `BETTER_AUTH_SECRET` in that same file.

- Open `/register` to create a customer account, then use `/login` and `/account`.
- For an admin, set `NEXASHOP_ADMIN_EMAIL` and `NEXASHOP_ADMIN_PASSWORD` in the ignored `.env.admin.local` file or in the current terminal, then run `npm run admin:create` and open `/admin`. Use a fresh email and a password with at least 12 characters.

Set `BETTER_AUTH_URL` to the HTTPS origin for a hosted environment and use a separate secret. Set `TRUSTED_CLIENT_IP_HEADER` only when the deployment's trusted reverse proxy overwrites that header. Direct connections share a per-endpoint rate limit.

## Catalogue and stock

1. Sign in as an administrator and create a category under `/admin/categories`.
2. Add a product under `/admin/products` with at least one size and colour variant. Upload up to four JPEG, PNG or WebP photos, each at most 1.5 MB.
3. Use the product's **Stock** link to record receiving or a correction against a variant SKU. Each adjustment requires a reason.
4. Set the product status to **Active** to show it under `/products`. Use **Archived** to remove it from the public catalogue while retaining its inventory history.

## Shopping preview

Search or filter under `/products`. Open an active product to choose an in-stock size and colour or save it to `/wishlist`. Open `/cart` to change quantities and see the current subtotal. Signing in merges a guest list into the account. Checkout and stock reservations arrive in Phase 2B.
