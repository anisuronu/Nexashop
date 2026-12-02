# Smart Fashion Commerce

## Complete Project Guide for VS Code + ChatGPT

> **Purpose:** Use this file as the main project instruction for
> building a beginner-friendly, full-stack fashion e-commerce website
> step by step. Open the project folder in VS Code, open the ChatGPT
> extension, and provide this file as project context. The coding
> assistant should inspect the actual workspace, make a practical plan,
> and implement the project in small, tested stages.
>
> **Project type:** Responsive web application\
> **Market:** Bangladesh\
> **Currency:** Bangladeshi Taka (BDT / ৳)\
> **Audience:** Men, Women and Kids\
> **AI strategy:** Gradual --- start with reliable rules and real store
> data; add advanced AI later.

------------------------------------------------------------------------

# 1. Project Vision

Build a modern, responsive fashion e-commerce platform inspired by the
shopping experience and broad feature set of websites such as
[Fabrilife](https://fabrilife.com/), but with original branding,
original layouts, and legally usable product images and content.

The website should help customers:

-   Discover and purchase clothing for men, women and kids.
-   Find matching clothing and accessories to complete an outfit.
-   See popular products and products frequently purchased together.
-   Save money through combo and bundle offers.
-   Discover new arrivals, seasonal collections and trending products.
-   Find products similar to a reference image they upload (later
    phase).
-   Build a shopping selection within their budget.
-   Eventually receive personalized fashion suggestions through an AI
    fashion assistant.

The business owner/admin should be able to manage products, sizes,
colors, stock, orders, offers, collections, recommendations and reports
from an admin dashboard without editing code.

## Important scope decision

This is a **web-only project**. Make it responsive for mobile, tablet
and desktop. Do not build a separate Android or iOS app in this project.

Do not attempt to build every advanced AI feature at the beginning.
First create a stable, working e-commerce website. Add smart features
gradually according to the roadmap in this document.

------------------------------------------------------------------------

# 2. How the Coding Assistant Must Work

The user is a beginner and needs a guided, step-by-step development
process. The assistant must behave like a patient senior full-stack
developer and mentor.

## 2.1 First inspect the workspace

Before changing or creating files:

1.  Inspect the currently opened project folder.
2.  Identify whether source code already exists.
3.  If an existing project exists, inspect its framework, dependencies,
    folder structure, database setup, routes, UI and current
    functionality.
4.  Do not replace an existing working project or rewrite it from
    scratch without a clear technical reason.
5.  If the folder is empty, create the project using the recommended
    stack in this document.
6.  Identify any missing prerequisites, such as Node.js, package
    manager, database or environment variables.
7.  Explain the findings in plain language.

If an existing source code project is present, **reuse and improve it
where practical**. Preserve working features unless the user approves a
change. If the existing technology differs from the recommended stack,
do not migrate automatically. First assess whether the existing stack
can support the requirements and recommend the simplest safe path.

## 2.2 Work in small stages

-   Do not generate the entire application in one response.
-   Work on one small milestone at a time.
-   Before a milestone, briefly explain what will be built and which
    files will be affected.
-   Implement the milestone, run the relevant checks and fix errors.
-   Summarize what changed and how the user can test it.
-   Then identify the next logical milestone and wait for the user to
    say **"Continue"** before starting it.
-   Do not ask the user to make technical decisions that can safely be
    made using this document.
-   Ask a question only when a genuine blocker or a business decision
    cannot reasonably be inferred.
-   Never claim that something works unless it has been implemented and
    tested.

## 2.3 Beginner-friendly communication

-   Explain technical terms simply.
-   Give exact terminal commands when the user needs to run them.
-   Say which terminal and which project folder to use.
-   Do not assume the user knows how to configure databases, environment
    variables, Git or deployment.
-   When a command requires user action, provide one clear command at a
    time where practical.
-   Never ask the user to paste passwords, API secrets or private keys
    into chat.
-   Use `.env.example` to document required environment variables. Keep
    real secrets in `.env.local` or the appropriate ignored environment
    file.

## 2.4 Code quality and safety

-   Use readable, maintainable and reusable code.
-   Use TypeScript where supported.
-   Avoid unnecessary packages and complicated architecture.
-   Do not hardcode products, prices, stock, sales figures or customer
    data in production features.
-   Demo/seed data must be clearly labelled as demo data.
-   Validate important operations on the server, not only in the
    browser.
-   Use database transactions for order, payment and inventory
    operations.
-   Never trust prices, discounts, stock counts or totals sent by the
    browser.
-   Do not expose customer personal data to other customers.
-   Do not store raw payment-card information.
-   Keep the project runnable after every milestone.
-   Add useful loading, empty, success and error states.
-   Do not leave buttons or forms that look functional but do nothing.

------------------------------------------------------------------------

# 3. Recommended Technology

| Area | Nexashop choice |
| --- | --- |
| Storefront and admin | One Next.js App Router application with separate layouts and an admin area under /admin |
| Language and tooling | TypeScript, Node.js 24, npm and ESLint |
| Styling and components | Tailwind CSS through PostCSS, accessible React components and Lucide icons |
| Backend | Next.js Route Handlers and server-only domain services under the same project |
| Database and models | MongoDB with Mongoose, retaining the database technology used by the reference backend |
| Authentication | Better Auth with the MongoDB adapter, HttpOnly session cookies and server-side role checks |
| Validation | Better Auth validates account inputs. Zod validates catalogue writes and will validate checkout inputs. |
| Images | Next.js Image for rendering. Local uploads use Sharp and MongoDB. Add Cloudinary when deployment storage is configured. |
| Analytics | Use real order and return data. Add Recharts when reporting screens need charts. |
| Smart features | Start with deterministic TypeScript outfit, bundle and budget services. Select embedding and model infrastructure when advanced discovery is implemented. |

The existing Admin, React storefront and Express API are references for workflows and data contracts. Keep the new application in nexashop-ecommerce. Add dependencies with the milestones that consume them. Phase 0A uses no database or live store API.

------------------------------------------------------------------------

# 4. Customer Website Requirements

Create a polished fashion-shopping experience with a clean, modern,
easy-to-use interface.

## 4.1 Main pages

-   Home page
-   All products / shop page
-   Category and subcategory pages
-   Product details page
-   Search results page
-   Wishlist page
-   Shopping cart
-   Checkout
-   Login and registration
-   Customer account
-   Order history and order tracking
-   Combo / bundle offers page
-   New arrivals page
-   Best sellers page
-   Seasonal collections page
-   Contact page
-   About page
-   FAQ, delivery, return and privacy policy pages

## 4.2 Homepage sections

The admin should be able to manage homepage banners and featured
sections.

Suggested order:

1.  Announcement bar
2.  Header, logo, navigation and search
3.  Hero banner / campaign
4.  Shop by category
5.  New arrivals
6.  Best sellers
7.  Trending products
8.  Complete Your Look / outfit suggestions
9.  Combo and bundle offers
10. Seasonal collections
11. Recommended for you (when customer data is available)
12. Customer reviews
13. Newsletter or promotional section
14. Footer

Do not show fake live sales, fake customer activity or fabricated
urgency.

## 4.3 Fashion categories

Support these initial categories, while allowing admins to create more:

-   Men
    -   T-shirts
    -   Shirts
    -   Pants and trousers
    -   Jeans
    -   Hoodies and sweatshirts
    -   Jackets
-   Women
    -   Tops
    -   Shirts
    -   Dresses
    -   Pants and trousers
    -   Jeans
    -   Kurtis and other clothing
-   Kids
    -   Boys
    -   Girls
    -   Baby wear
-   Accessories
    -   Caps
    -   Bags
    -   Watches
    -   Belts
-   Footwear
    -   Sneakers
    -   Sandals
    -   Shoes

Category and subcategory structure must be editable in the admin panel.

------------------------------------------------------------------------

# 5. Product Catalogue and Product Details

Each product should support:

-   Product name and unique slug
-   SKU or product code
-   Category and subcategory
-   Brand (optional)
-   Description
-   Multiple product images
-   Regular price
-   Sale price (optional)
-   Product status: draft, active or archived
-   Color options
-   Size options
-   Fabric / material
-   Fit: slim, regular, oversized, etc.
-   Pattern: plain, printed, graphic, etc.
-   Style: casual, formal, streetwear, etc.
-   Occasion
-   Season: summer, winter, spring, monsoon, all-season
-   Gender / collection: men, women, kids, unisex
-   Tags
-   SEO title and description
-   Product variants and variant-level stock

## Variant and stock rules

A product may have several variants. For example, a black T-shirt may
have S, M, L and XL sizes, each with its own SKU and stock quantity.

-   Track inventory per variant, not just per product.
-   A sold-out size must not make all other sizes unavailable.
-   Display only valid available options.
-   Prevent checkout when requested stock is unavailable.
-   Keep an inventory movement history for stock changes.

------------------------------------------------------------------------

# 6. Smart Feature 1 --- Outfit Recommendation

This is one of the project's main differentiating features.

## Customer experience

When a customer views a product, show a section such as:

**Complete Your Look**

Examples:

-   T-shirt → matching pants, jeans, shoes or accessories.
-   Pants → matching T-shirt or shirt.
-   Shirt → matching trousers.
-   Hoodie → matching jeans or pants.
-   Dress → matching accessories or footwear.

The customer should be able to:

-   View suggested matching products.
-   See each suggested product's image, price and availability.
-   Select size and color where applicable.
-   Add one suggested item to cart.
-   Add a complete outfit to cart.
-   Save an outfit for later.

## Initial recommendation method

Start with a **rule-based recommendation engine**. Do not require a paid
AI API for the first version.

Use product attributes:

-   Category
-   Color
-   Pattern
-   Fabric
-   Fit
-   Style
-   Occasion
-   Season
-   Gender / collection
-   Price range

Admins should be able to define and manage matching rules and manually
connect products or create curated outfit sets.

Example rule:

-   Source category: T-shirt
-   Target category: pants
-   Occasion: casual
-   Compatible colors/styles: configured by admin

The engine should only recommend active products with available stock.
Make recommendations configurable and explainable.

Later, improve ranking with customer preferences and purchase/browsing
history. AI may help rank choices, but it must use actual catalogue
data.

------------------------------------------------------------------------

# 7. Smart Feature 2 --- Best Sellers and Social Proof

Show popular products based on real store activity.

## Customer-facing sections

-   Best Sellers
-   Trending This Week
-   Popular in Men's Collection
-   Popular in Women's Collection
-   Popular in Kids' Collection
-   Frequently Bought Together
-   Customers Also Bought

## Admin analytics

-   Top 10 / 20 / 50 products
-   Units sold
-   Net sales revenue
-   Date range filters
-   Category filters
-   Product ranking
-   Stock availability
-   Exportable report where practical

## Sales calculation rules

-   Count eligible delivered/completed sales.
-   Exclude cancelled orders.
-   Subtract returned quantities.
-   Support partial returns.
-   Keep pending and processing orders separate from completed sales.
-   Use the order-item purchase-price snapshot for historical revenue
    calculations.
-   Make the reporting period clear.

## Privacy

Never show another customer's name, phone number, address or personal
order details. Show only aggregated information, for example:

-   "128 units sold this month"
-   "Popular among shoppers"
-   "Frequently purchased with this product"

Only show exact counts when the underlying data supports them. Do not
fabricate popularity numbers.

------------------------------------------------------------------------

# 8. Smart Feature 3 --- Combo and Bundle Offers

Allow admins to create promotions such as:

-   Buy 2 Get 1
-   Buy 3 and save
-   3 T-shirts for a fixed price
-   Shirt + pants outfit bundle
-   Mix & Match bundle
-   Quantity-based discount
-   Selected-category bundle

## Admin controls

-   Bundle name and description
-   Products included
-   Required quantity
-   Regular total price
-   Bundle price or discount rule
-   Start and end dates
-   Active / inactive status
-   Stock and purchase limits
-   Whether customers can choose colors and sizes

## Customer experience

-   Display bundle products and savings clearly.
-   Let customers choose eligible variants for Mix & Match.
-   Add the bundle to cart.
-   Show the original price, offer price and savings.
-   Recalculate and validate the offer on the server during checkout.

## Inventory and pricing rules

-   Deduct inventory for every included product variant.
-   Validate all bundle conditions on the server.
-   Prevent expired or inactive bundles from being purchased.
-   Do not allow a discount to be applied twice accidentally.
-   Make clear whether coupons can be combined with bundles.

------------------------------------------------------------------------

# 9. Smart Feature 4 --- Seasonal and Trending Collections

Support collections such as:

-   Winter Collection
-   Summer Collection
-   Spring Collection
-   Monsoon Collection
-   Eid Collection
-   Ramadan Collection
-   New Arrivals
-   Trending Now

Admins must be able to:

-   Create a collection or campaign.
-   Set start and end dates.
-   Add and remove products.
-   Upload a banner.
-   Set display order.
-   Activate or deactivate the collection.

A later trending score may use normalized sales, product views, wishlist
activity and recent sales growth. The score should be based on real data
and its logic should be documented.

Do not claim that the system knows current fashion trends automatically
unless a reliable data source or verified store data supports that
claim. Initially combine admin curation with store analytics.

------------------------------------------------------------------------

# 10. Smart Feature 5 --- Budget-Based Shopping

Let customers enter a budget and request product combinations.

Example:

"My budget is ৳2,000--৳2,500. What can I buy?"

The customer may also select:

-   Men / Women / Kids
-   Product type
-   Size
-   Style
-   Occasion
-   Season

Possible suggestions:

-   Two T-shirts + one pair of pants
-   One shirt + one pair of pants
-   Three T-shirts
-   One casual outfit

## Required logic

1.  Read real active products and available variants from the database.
2.  Use current server-side prices.
3.  Respect selected size and stock.
4.  Build useful combinations.
5.  Apply eligible bundle discounts correctly.
6.  Keep the total at or below the customer's maximum budget.
7.  Show itemized products and the total.
8.  Allow the customer to replace an item or add the selection to cart.

The budget engine must use deterministic backend calculations. An AI
model may explain or rank results later, but must never invent products,
prices or stock.

------------------------------------------------------------------------

# 11. Smart Feature 6 --- Visual Search (Later Phase)

Allow a customer to upload a reference image of a clothing item and find
similar products in the store.

Phase 4 uses the following local approach:

-   Validate and safely process the uploaded image.
-   Extract versioned colour, spatial layout and texture features with Sharp.
-   Store those features alongside catalogue images and index older photos as needed.
-   Rank the nearest features in the active catalogue. Semantic image models remain a possible extension.
-   Filter results by active status and available stock.
-   Show similar products with their actual images and prices.

Start this only after the normal product catalogue, image storage and
search are working.

Do not promise exact matches. Explain that results are visually similar
suggestions.

------------------------------------------------------------------------

# 12. Smart Feature 7 --- AI Fashion Assistant (Later Phase)

A chat-style assistant may answer questions such as:

-   "Suggest a casual outfit within ৳2,500."
-   "Which pants match this shirt?"
-   "Show me winter collection products."
-   "Find something similar to this picture."

The assistant must call the application's own product, stock, price and
recommendation services. It must not invent products or claim
unavailable items are in stock.

Keep the assistant optional and introduce it after core shopping works.
The first version interprets common shopping requests with local rules and
calls the actual catalogue, budget, outfit and published-collection services.

------------------------------------------------------------------------

# 13. Other Features --- Later Enhancements

Do not build these before the core store is stable:

1.  Virtual try-on.
2.  Smart size recommendation.
3.  Wishlist price-drop and restock alerts.
4.  Personalized shopping feed.
5.  Customer photo reviews.
6.  Smart cart upselling.
7.  Loyalty points and membership.
8.  Referral programme.

These are future enhancements, not requirements for the first release.

------------------------------------------------------------------------

# 14. Customer Account and Checkout

Customer account:

-   Registration and login
-   Profile
-   Multiple delivery addresses
-   Wishlist
-   Cart
-   Order history
-   Order details and tracking
-   Saved outfits (when implemented)
-   Reviews
-   Return requests
-   Notifications

Checkout:

-   Customer information
-   Delivery address
-   Shipping method and charge
-   Coupon code
-   Bundle discount
-   Order summary
-   Payment method
-   Final payable total

For Bangladesh, plan for Cash on Delivery and an appropriate local
payment gateway. Select and integrate a real provider only after its
merchant account, credentials and documentation are available.

Never store raw card details. Verify payment status through secure
server-side provider callbacks/webhooks.

------------------------------------------------------------------------

# 15. Order and Inventory Management

Suggested order lifecycle:

1.  Placed
2.  Confirmed
3.  Processing
4.  Packed
5.  Shipped
6.  Delivered

Other possible statuses:

-   Cancelled
-   Return requested
-   Returned
-   Partially returned
-   Refunded

Keep payment status separate from order status.

Inventory requirements:

-   Stock in / stock out
-   Variant-level stock
-   Reserved stock
-   Stock adjustments
-   Low-stock alerts
-   Inventory movement history
-   Return restocking rules

Use database transactions for order creation, stock reservation and
payment-related changes. Prevent overselling when two customers attempt
to buy the last unit at the same time.

------------------------------------------------------------------------

# 16. Admin Panel Requirements

Create a protected admin area with role-based permissions.

## Main navigation

1.  Dashboard
2.  Products
    -   All products
    -   Add product
    -   Categories
    -   Variants
    -   Images
3.  Orders
    -   All orders
    -   Pending
    -   Processing
    -   Shipped
    -   Delivered
    -   Returns
4.  Customers
5.  Inventory
    -   Current stock
    -   Stock movements
    -   Low-stock items
6.  Outfit Recommendation
    -   Matching rules
    -   Curated outfit sets
7.  Sales Intelligence
    -   Best sellers
    -   Revenue
    -   Category reports
8.  Combo Offers
9.  Collections
    -   New arrivals
    -   Seasonal
    -   Trending
10. Marketing
    -   Coupons
    -   Campaigns
11. Reviews
12. Settings
    -   Payment
    -   Shipping
    -   Website content
13. Users and Permissions

## Dashboard overview

Show real data:

-   Total orders
-   Total revenue
-   Sales for selected period
-   Average order value
-   Best-selling products
-   Recent orders
-   Low-stock products
-   Category performance

All admin functions must be backed by working APIs and database
operations. Do not create a visual-only dashboard with fake metrics.

------------------------------------------------------------------------

# 17. Database Design Requirements

Use MongoDB and Mongoose. Model these domain entities as collections or embedded documents, with required references, unique indexes and explicit data migrations.

Create and document the following entities as needed:

## Users and customers

-   users
-   roles
-   permissions
-   user_roles
-   role_permissions
-   customer_profiles
-   customer_addresses
-   customer_preferences
-   customer_events

## Catalogue

-   categories
-   brands
-   products
-   product_variants
-   product_images
-   product_attributes
-   product_attribute_values
-   product_tags
-   product_tag_map
-   product_reviews

## Shopping and orders

-   carts
-   cart_items
-   wishlists
-   wishlist_items
-   orders
-   order_items
-   order_status_history
-   payments
-   shipments
-   returns
-   return_items
-   refunds

## Inventory

-   inventory
-   inventory_movements
-   stock_reservations

## Promotions

-   bundles
-   bundle_items
-   coupons
-   coupon_usage
-   campaigns
-   campaign_products
-   seasonal_collections
-   seasonal_products

## Smart features

-   outfit_rules
-   outfit_combinations
-   outfit_combination_items
-   recommendation_logs
-   trending_scores

## Future AI

-   product_embeddings
-   image_search_logs

## Data rules

-   Store integer poisha for money and avoid floating-point money
    calculations.
-   Store order-item product name, SKU, unit price and relevant variant
    information as historical snapshots.
-   Use unique SKUs for variants.
-   Use timestamps consistently.
-   Use soft archive/deactivation where historical records must remain.
-   Add indexes for common filters and lookups.
-   Keep audit/history records for important admin and inventory
    actions.
-   Do not store unnecessary personal information.
-   Do not add complex tables before the corresponding feature is
    needed; keep the schema extensible and implement it in stages.

------------------------------------------------------------------------

# 18. API Design

Use versioned endpoints under `/api/v1/`.

Organize APIs into modules:

## Public/customer APIs

-   `/auth/*`
-   `/products`
-   `/products/:slug`
-   `/categories`
-   `/search`
-   `/cart`
-   `/cart/items`
-   `/wishlist`
-   `/orders`
-   `/orders/:id`
-   `/recommendations/outfit/:productId`
-   `/recommendations/frequently-bought/:productId`
-   `/products/best-sellers`
-   `/products/trending`
-   `/collections/seasonal`
-   `/shopping/budget-plan`

## Future AI APIs

-   `/search/visual`
-   `/recommendations/personalized`
-   `/assistant/chat`

## Admin APIs

-   `/admin/dashboard`
-   `/admin/products`
-   `/admin/categories`
-   `/admin/orders`
-   `/admin/customers`
-   `/admin/inventory`
-   `/admin/analytics/top-products`
-   `/admin/bundles`
-   `/admin/campaigns`
-   `/admin/outfit-rules`
-   `/admin/settings`

Use consistent response formats, pagination, filtering, validation and
useful error messages. Enforce authentication and authorization on
protected routes.

------------------------------------------------------------------------

# 19. Non-Functional Requirements

## Performance

-   Optimize and resize images.
-   Use lazy loading where appropriate.
-   Paginate product and order lists.
-   Add database indexes.
-   Avoid unnecessary database queries.
-   Cache only where it is safe and useful.
-   Measure performance rather than assuming it is fast.

## Security

-   Secure password hashing.
-   Secure sessions and cookies.
-   Role-based authorization.
-   Server-side validation.
-   Rate limiting for sensitive endpoints.
-   Protection against common web vulnerabilities.
-   Secure payment webhook verification.
-   Secrets in environment variables only.
-   No private customer data in public pages or logs.

## SEO and accessibility

-   Product-specific page titles and descriptions.
-   Clean URLs.
-   Sitemap and robots configuration.
-   Appropriate structured data where applicable.
-   Accessible labels and keyboard navigation.
-   Responsive layouts and readable contrast.

## Reliability

-   Database backups.
-   Error logging.
-   Safe migrations.
-   Graceful error and empty states.
-   Tests for checkout, pricing, inventory and permissions.

------------------------------------------------------------------------

# 20. Development Roadmap

Build in this order. Do not jump ahead just because an advanced feature
sounds exciting.

## Phase 0 --- Workspace inspection and setup

-   Inspect existing files and source code.
-   Decide whether to safely reuse the existing project or create a new
    one.
-   Confirm runtime and package manager.
-   Set up the application.
-   Configure environment variables.
-   Configure database connection.
-   Set up Git if available.
-   Create a simple working application.

**Phase 0A review:** The app runs locally and the storefront foundation opens in a browser.

**Phase 0B review:** The dedicated development database connection and replica-set support are verified.

## Phase 1 --- Foundation and catalogue

-   Project structure
-   Database schema and migrations
-   Authentication
-   Roles and permissions
-   Admin layout
-   Category management
-   Product management
-   Product variants
-   Image upload
-   Inventory basics

**Done when:** Admin can create a product with images, sizes, colors and
stock, and the customer can browse it.

## Phase 2 --- Core shopping

-   Homepage
-   Product listing and filters
-   Product details
-   Search
-   Wishlist
-   Cart
-   Checkout
-   Order creation
-   Order history
-   Admin order management
-   Stock reservation and inventory safety

**Done when:** A customer can complete a test purchase flow and the
admin can manage the order.

## Phase 3 --- Business and smart shopping

-   Outfit matching rules
-   Complete Your Look
-   Best sellers
-   Sales reports
-   Combo and bundle offers
-   Seasonal collections
-   Budget shopping engine

**Done when:** All these features use real products, prices, stock and
order data.

## Phase 4 --- Advanced AI

-   Visual search
-   Personalized recommendations
-   AI fashion assistant

**Done when:** AI features return products from the real catalogue and
respect price and stock.

## Phase 5 --- Retention enhancements

-   Loyalty points
-   Smart size suggestions
-   Price-drop alerts
-   Restock alerts
-   Customer photo reviews
-   Advanced cart recommendations

## Phase 6 --- Testing and launch

-   Functional testing
-   Checkout and payment testing
-   Inventory concurrency testing
-   Security checks
-   Mobile and desktop testing
-   SEO checks
-   Backup and recovery plan
-   Production deployment

Do not launch with unfinished checkout, payment, stock or security
logic.

------------------------------------------------------------------------

# 21. Acceptance Checklist

A feature is not complete until it has been implemented and tested.

  -----------------------------------------------------------------------
  Area                                Acceptance condition
  ----------------------------------- -----------------------------------
  Product catalogue                   Admin can add, edit and archive
                                      products

  Variants                            Each size/color combination has
                                      correct stock

  Search                              Customer can find relevant products

  Cart                                Quantities and prices are
                                      recalculated correctly

  Checkout                            Server validates price, stock and
                                      discounts

  Orders                              Order history and status changes
                                      work

  Inventory                           No accidental negative stock or
                                      overselling

  Outfit recommendations              Only relevant, active and available
                                      products appear

  Best sellers                        Cancelled and returned quantities
                                      are excluded

  Bundles                             Bundle rules and prices are
                                      validated on server

  Seasonal collections                Admin can schedule and manage
                                      products

  Budget shopping                     Suggested total never exceeds
                                      maximum budget

  Visual search                       Similar products come from the real
                                      catalogue

  Admin                               Protected by role-based permissions

  Responsive UI                       Works on mobile, tablet and desktop
  -----------------------------------------------------------------------

------------------------------------------------------------------------

# 22. Required Project Documentation

Maintain these documents in the repository and update them as the
project grows:

-   `README.md` --- setup and run instructions.
-   `PROJECT_PLAN.md` --- phases and progress.
-   `ARCHITECTURE.md` --- system architecture and important decisions.
-   `DATABASE.md` --- database entities and relationships.
-   `API.md` --- API endpoints and examples.
-   `.env.example` --- required environment variable names without
    secrets.
-   `CHANGELOG.md` --- important changes.

Also maintain a simple checklist of completed, in-progress and pending
tasks.

------------------------------------------------------------------------

# 23. FIRST INSTRUCTION --- Start Here

You are now the senior developer responsible for guiding this project.

**Do not start by generating the whole website.**

Your first response and actions must be:

1.  Inspect the opened workspace and identify whether it contains an
    existing project.
2.  Report the detected framework, language, package manager and
    database setup, if any.
3.  If source code exists, explain how you will preserve and reuse it.
4.  If the workspace is empty, propose the minimal setup using the
    recommended stack.
5.  Identify any actual blockers. Do not ask questions already answered
    in this document.
6.  Create or update `PROJECT_PLAN.md` with the roadmap and a task
    checklist.
7.  Begin only the first small setup task after explaining it.
8.  Run the relevant checks and report their actual results.

After completing the first milestone, stop and wait for the user to say
**"Continue"** before starting the next milestone.

**Remember:** The user is a beginner. Keep the process simple, explain
each step, avoid unnecessary complexity, and build a working project
gradually. The goal is a reliable, maintainable fashion e-commerce
website---not a large collection of unfinished features.
