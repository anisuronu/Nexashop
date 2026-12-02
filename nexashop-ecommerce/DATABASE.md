# Database

The server connects to MongoDB through Mongoose using `MONGODB_URI`. The loopback-only development replica set supports transactions and keeps data under `.local-mongo/`. Use a separate managed replica set and credentials for deployment. Data models, indexes and migrations will be documented as they are implemented.

Better Auth uses the same MongoDB client through its transactional adapter. It owns the `user`, `account`, `session` and `rateLimit` collections. The adapter creates auth indexes, including unique email and session token indexes. Each user has either the `customer` or `admin` role.

The catalogue stores top-level categories and one level of subcategories. Products reference their category and embed size and colour variants with globally unique SKUs and integer stock. Money is stored in integer poisha. Photos are normalized to WebP and stored in a separate image collection. Product edits that add or remove photos use a transaction.

Inventory writes update the selected variant and insert an audit record in the same transaction. Each record captures the actor, SKU, delta, resulting balance, reason and timestamp. Stock starts at zero. A product version check stops a stale edit from overwriting a newer stock adjustment.

The `shoppinglists` collection stores a wishlist of product IDs and cart lines with product ID, SKU and quantity. Each list has one unique owner. Account lists use the account ID. Guest lists use a hash of a random HttpOnly cookie and have a 30-day inactivity expiry. Guest-to-account merges are transactional. Cart prices and availability come from the current catalogue.

Each order stores an account ID, order number, checkout request key, delivery details and immutable purchase prices, quantities and SKU details. The `accountId` and `requestKey` index makes checkout retries idempotent. Fulfilment, payment and return statuses are recorded separately. The tracking history records status changes and return reviews.

Order placement reduces sellable inventory and writes one movement per SKU in the same transaction that creates the order and clears the cart. Cancellation restores the reserved quantities. An approved return restores only the returned quantities and records the confirmed refund in poisha.

Campaigns store scheduled publication dates, banner references and ordered product IDs. Outfit rules store category and attribute criteria or curated product references. A shopping list can save sets of product IDs as outfits. Older lists without outfits are read as having an empty set.

Sales reports read delivered orders and their historical purchase prices. They subtract approved return quantities and exclude delivery fees. The admin report uses the current catalogue category and looks up sellable stock separately from historical units.

Coupons store scheduled validity, minimum merchandise subtotal and a transactional redemption count. Bundles store recipe quantities or product/category eligibility and per-order limits. New orders snapshot the selected promotion and each line's net payment amount. Returns refund the corresponding cumulative portion of that net amount in integer poisha. Older items fall back to the original unit price.

Product images store versioned numeric visual features. Older images are indexed when first encountered in a visual search. Reference uploads are processed for the request and discarded. Recommendation preferences are keyed by account and only enable history signals when selected by the account owner.

Variant chest and waist measurements are optional garment circumferences. Price-drop and restock events are committed with catalogue and stock writes. Account-specific watches record their start and read times, and display matching events from the start of the watch.

Reviews are unique per account and product. They store moderation status and an optional image reference. Public reads show approved submissions, without account identifiers. Pending or rejected review photos are private to the author and administrators.

Reward wallets store an integer balance, a unique referral code and the order that qualified a referral. The ledger records each adjustment. New orders snapshot the points spent and each line's allocation. The cash refund uses the remaining item payment, and point restoration uses the corresponding cumulative point allocation. Order, inventory, and reward changes commit together.

## Backup and recovery

- Enable scheduled encrypted backups on the hosted replica set. Record the retention period and the recovery point and recovery time your store needs. Check the latest successful backup before a release.
- For a manual single-database archive, pause application writes before running `mongodump --uri "<source database URI>" --archive="<protected archive path>" --gzip`. Resume writes once the dump finishes. Keep the archive in restricted backup storage because it contains account and order data. For recovery to a specific point in time, use the managed replica set's snapshot and oplog recovery features where supported.
- Restore to a fresh, isolated database on a compatible MongoDB version. Use `mongorestore --uri "<restore cluster URI>" --archive="<archive path>" --gzip --stopOnError --nsFrom "<source-db>.*" --nsTo "<restore-db>.*"`. Compare collection counts and verify orders, stock, images and unique indexes before any cutover. Point a test instance at the restored database to check readiness and order reads. Record the restore time and recovery point.
- The launch smoke test can run this drill with fixture data. Set `NEXASHOP_MONGODB_TOOLS_DIR` to the binaries folder and run `npm run test:launch` after the build. The test verifies an order and the unique checkout index in the restored namespace and removes the generated test databases.

[MongoDB backup reference](https://www.mongodb.com/docs/database-tools/mongodump/) and [MongoDB restore reference](https://www.mongodb.com/docs/database-tools/mongorestore/).
