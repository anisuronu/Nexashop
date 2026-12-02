# Nexashop implementation plan

The [adapted project guide](smart_fashion_commerce_project_guide.md) defines the feature scope. Each milestone ends with local checks and a browser preview where applicable. Start the next milestone after feedback. Push after explicit approval.

| Milestone | Status | Review outcome |
| --- | --- | --- |
| 0A · Local foundation | Approved | The responsive storefront preview runs locally. |
| 0B · Development database | Approved | The readiness endpoint returns HTTP 200. Transaction commit and rollback passed locally. |
| 1A · Accounts and admin access | Approved | Customer signup and login, server-side admin permissions and logout. |
| 1B · Catalogue and inventory | Approved | Create categories and products, upload photos, and track stock by variant. |
| 2A · Browse and cart | Ready for review | Search the shop, filter available variants, save products, and update quantities in a guest or account cart. |
| 2B · Orders and COD | Pending | Place and track an order, validate server pricing and stock, and manage fulfilment, returns and cancellations in admin. |
| 3 · Smart shopping and reporting | Pending | Use outfit rules, saved looks, real sales reports, related purchases, collections, coupons, bundles and budget combinations. |
| 4 · Advanced discovery | Pending | Validate visual search, personalization and the fashion assistant against the live catalogue. |
| 5 · Retention enhancements | Pending | Review size suggestions, alerts, photo reviews, loyalty, referrals, cart suggestions and try-on separately. |
| 6 · Launch validation | Pending | Verify payments, concurrent checkout, permissions, responsive UI, SEO, backups and recovery before launch. |

Online payment integration follows provider and merchant-account selection. COD is the first end-to-end payment path.
