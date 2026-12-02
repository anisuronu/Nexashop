# Nexashop implementation plan

The [adapted project guide](smart_fashion_commerce_project_guide.md) defines the feature scope. Each milestone ends with local checks and a browser preview where applicable. Start the next milestone after feedback. Push after explicit approval.

| Milestone | Status | Review outcome |
| --- | --- | --- |
| 0A · Local foundation | Approved | The responsive storefront preview runs locally. |
| 0B · Development database | Approved | The readiness endpoint returns HTTP 200. Transaction commit and rollback passed locally. |
| 1A · Accounts and admin access | Approved | Customer signup and login, server-side admin permissions and logout. |
| 1B · Catalogue and inventory | Approved | Create categories and products, upload photos, and track stock by variant. |
| 2A · Browse and cart | Approved | Search, filter variants, save products and manage guest and account carts. |
| 2B · Orders and COD | Approved | Place and track COD orders, reserve stock, and manage fulfilment, cancellation and partial returns. |
| 3A · Discovery and reporting | Approved | Configure outfits, publish scheduled collections, discover actual co-purchases, and export net sales. |
| 3B · Promotions and budget shopping | Approved | Configure offers, apply a coupon, and find selections within a budget with promotion-aware checkout and returns. |
| 4 · Advanced discovery | Ready for review | Compare a reference photo, set recommendation preferences, and ask the shopping assistant about available catalogue items. |
| 5 · Retention enhancements | Pending | Review size suggestions, alerts, photo reviews, loyalty, referrals, cart suggestions and try-on separately. |
| 6 · Launch validation | Pending | Verify payments, concurrent checkout, permissions, responsive UI, SEO, backups and recovery before launch. |

Online payment integration follows provider and merchant-account selection. COD is the first end-to-end payment path.
