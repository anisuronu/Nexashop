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
| 4 · Advanced discovery | Approved | Compare a reference photo, set preferences and ask the catalogue-backed shopping assistant. |
| 5A · Product and shopping retention | Approved | Use size suggestions, price and restock watches, moderated reviews and cart suggestions. |
| 5B · Loyalty, referrals and try-on | Approved | Earn and redeem points, apply a referral code, check cancellation and return adjustments, and place a garment in a local 2D preview. |
| 6 · Launch validation | Approved | Production build, COD checkout and stock, permissions, responsive storefront, SEO, and fixture backup and restore. |

Online payment integration follows provider and merchant-account selection. COD is the first end-to-end payment path.

The Render Blueprint is ready for a hosted release. Provisioning the web service and the production MongoDB replica set, preparing the initial catalogue, and running the hosted smoke test are pending.
