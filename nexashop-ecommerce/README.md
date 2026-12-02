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

Search or filter under `/products`. Open an active product to choose an in-stock size and colour or save it to `/wishlist`. Open `/cart` to change quantities and see the current subtotal. Signing in merges a guest list into the account.

## Local COD checkout

Sign in and choose **Checkout** from a cart with available items. Enter the recipient and delivery address, review the total and place the order. `/orders` shows the account's orders and fulfilment history.

The default delivery fees are BDT 60 for Dhaka district and BDT 120 elsewhere. Configure these amounts in integer poisha using `NEXASHOP_DHAKA_DELIVERY_POISHA` and `NEXASHOP_OUTSIDE_DHAKA_DELIVERY_POISHA`. For Dhaka district, enter Dhaka or ঢাকা in the district field.

Use `/admin/orders` to advance fulfilment and confirm cash collection on delivery. Customers can cancel before processing. Administrators can cancel before shipment. After delivery, customers can request a partial return. Administrators can review it and record a cash refund after receiving the items. Return refunds use the purchase price of the returned items and exclude the original delivery fee. Cash collection and refunds are recorded manually.

## Discover and report on products

- Use `/admin/outfits` to match two categories with a rule or curate an outfit using product codes. A matching in-stock source product displays the outfit on its detail page. Customers can choose variants, add the outfit to cart together, or save it to Wishlist.
- Use `/admin/collections` to order products by code, upload a banner and schedule publication. Dates are inclusive and use Dhaka time. Published collections appear under `/collections`.
- Use `/admin/reports` to filter delivered sales by date or category and export the selected ranking. Units and merchandise revenue subtract returned items. The public Discover page shows best sellers and seven-day trends when eligible sales exist.

## Promotions and budget shopping

- Use `/admin/promotions` to schedule fixed or percentage coupons and set their minimum subtotal or redemption limit. Create fixed-set or mix-and-match bundles with a fixed price, percentage off, or cheapest units free.
- Use `/offers` to select in-stock variants. The cart compares active bundles with the entered coupon and applies whichever saves the most. Bundle limits apply per order. Coupon usage is counted at checkout and released on cancellation.
- Use `/budget` to find itemized in-stock selections matching a merchandise budget and optional filters. You can replace one item while retaining the others. The server rechecks the selection budget and stock when you add it.

## Advanced discovery

- Open `/visual-search` and submit a JPEG, PNG or WebP photo up to 1.5 MB. The local visual matcher compares colour distribution, spatial layout and coarse texture with stored product photos. Results are approximate and drawn from in-stock products.
- Open `/recommendations` and sign in to enable personalization. Choose favourite categories and optionally include your wishlist and retained delivered purchases. Turning personalization off clears those settings.
- Open `/assistant` for catalogue, budget, collection or photo-search questions. Use **Ask about this item** on a product page for outfit questions. The assistant uses local rules and store queries. It needs no external API key.

## Shopping retention

- Enter garment chest or waist circumference in centimetres for each measured variant in Admin Products. **Find your size** compares those measurements with the customer's body measurements and fit preference, then suggests an available variant.
- Sign in to watch a product's price from its detail page or wishlist. Use the product page to watch a sold-out SKU. Updates appear in `/alerts` for the subscribing account.
- Customers with a retained item from a delivered order can send a star rating, review and an optional photo. Use `/admin/reviews` to approve or reject pending submissions. Edited reviews return to moderation.
- The cart suggests available outfit matches and products bought together with its items.

## Loyalty, referrals and virtual try-on

- Signed-in customers can open `/rewards` and earn 1 point per BDT 100 paid on retained delivered merchandise. Each point is worth BDT 1 and covers up to half the qualifying merchandise subtotal after promotions. Apply points at checkout.
- Share the referral code available in Rewards. The invited customer enters it before their first order. Each account receives 50 points after the first eligible paid delivery. Returning all paid items from that delivery reverses the reward.
- Cancellation and eligible returns restore applied points. Returns also update the points earned on retained merchandise. Adjustments can leave a negative balance that future earnings offset. Rewards apply to orders placed after this feature was added.
- Open `/try-on` or **Preview on your photo** on a product with a photo. Upload your own photo, adjust the garment overlay, and download the approximate 2D result. Reference photos are processed in the browser.

## Launch validation

With the local replica set running, use `npm run lint`, `npm run typecheck`, `npm run build` and `npm run test:launch`. The launch test starts the built app on an available loopback port and creates a disposable database with sample products and accounts. It checks search metadata, order access, competing checkouts for one unit, duplicate submissions, COD collection and the admin sales export. To include a restore drill, set `NEXASHOP_MONGODB_TOOLS_DIR` to the folder containing `mongodump` and `mongorestore` before running the test.

### Hosted release

1. Use Node.js 24 and a dedicated MongoDB replica set. Set `MONGODB_URI`, a separate random `BETTER_AUTH_SECRET`, and `BETTER_AUTH_URL` to the site's exact HTTPS origin. Keep these settings in the hosting service's environment.
2. Run `npm ci`, `npm run build` and `npm start`. Route HTTPS through the hosting service, then verify that the catalogue loads and repeat signup, checkout and COD confirmation with approved test accounts on the hosted site.
3. Verify a backup restore against a separate database. See [the database recovery procedure](DATABASE.md#backup-and-recovery).
4. When the public site is ready for indexing, set `NEXASHOP_SITE_URL` to its HTTPS origin at build and runtime. Verify `/robots.txt`, `/sitemap.xml` and a product's canonical URL on that domain. Preview environments block indexing by default.

Hosted checkout currently uses cash on delivery. Online payments require a provider and merchant account before integration and testing.

### Render and MongoDB Atlas

The [Render Blueprint](render.yaml) defines a Node.js 24 Web Service in Singapore on the paid Starter plan. When connecting the GitHub repository to a Render Blueprint, choose `nexashop-ecommerce/render.yaml` as the Blueprint path. Render generates `BETTER_AUTH_SECRET` and uses the assigned HTTPS URL for authentication unless you set `BETTER_AUTH_URL`. The service deploys the reviewed `main` commit when deployed manually. [Render Blueprint setup](https://render.com/docs/infrastructure-as-code)

- Provision an Atlas replica set with backups. Use the closest supported Atlas region to the Render service. Restrict the app user to `readWrite` on the production database, and allow Atlas connections from the Render service's outbound ranges. Set the MongoDB URI, including the database name, through Render's secret settings. [Render outbound IPs](https://render.com/docs/outbound-ip-addresses) · [Atlas IP access lists](https://www.mongodb.com/docs/atlas/security/ip-access-list/)
- Check `/api/v1/health/ready` after deployment. Run `npm run admin:create` in an authorized terminal with temporary environment variables for the owner account. Set a fresh password and pass it to the owner securely. Publish the launch catalogue from Admin, then verify the hosted checkout.
