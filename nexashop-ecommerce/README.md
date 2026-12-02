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
