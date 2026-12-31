# Reyalo Market

Reyalo Market is a multi-vendor marketplace for everyday products. Shoppers browse listings, save favourites and send a cart enquiry through WhatsApp. Vendors manage their own inventory. A Super Admin reviews new vendors and product listings before they appear in the store.

**The cart supports WhatsApp enquiries.** Sending a cart message does not create an order, reserve stock or collect a payment. All enquiries go to the Super Admin at **+91 7275331356**. The admin uses the product ID to find the listing, checks with the vendor and replies to the customer manually.

## Reyalo Market website flow

| Stage | What happens |
| --- | --- |
| Guest shopping | Anyone can explore products, save favourites and send a WhatsApp enquiry without an account. |
| Vendor registration | The Super Admin reviews the application. Only approved vendors see **Add product**. |
| Product review | The Super Admin checks each submission before publication and can edit, pause or delete listings. A vendor can edit or delete only their own products. |
| Paid checkout | A customer signs in or creates an account, pays Reyalo Market by UPI and submits the UTR. |
| Payment verification | The Super Admin verifies the UTR and amount against bank credit before dispatch. |
| Commission | Each verified sale earns the Super Admin 5%. On a ₹1,000 sale, the Super Admin retains ₹50 and transfers ₹950 to the vendor. |
| Payment history | Vendors see their own submitted payments and pending payouts. The Super Admin sees all vendors in **Payments** and records payout references. |

## How shopping works

1. **Find a product.** Search by name, description or category. Browse Ayurveda, Beauty, Skincare, Haircare, Wellness, Home & Kitchen, Fashion and Grocery. The Deals page shows products with a selling price below their original price.
2. **Explore the listing.** Open a product card to enlarge the image, read the description, check the price and stock, choose a quantity and browse related products.
3. **Save or add items.** The heart saves a product to the wishlist. When a signed-out shopper selects **Add to Cart**, they can log in, create an account or continue as a guest. The selected quantity carries through that choice.
4. **Review the cart.** Adjust quantities or remove items. The cart shows the number of distinct products, total units, line totals and estimated value in Indian rupees.
5. **Send an enquiry.** Add a question and select **Enquire on WhatsApp**. The draft includes the product list, quantities, prices, estimated total and question. Review the draft and tap **Send** in WhatsApp. The site does not automatically include a saved address.

The cart and wishlist use browser local storage. They remain on the same browser after logout and do not sync across devices. On a shared device, remove saved items or clear site data when finished.

### Sample products

The catalog includes 16 sample products across eight categories. Samples appear when a category has no active vendor listings. When a vendor listing goes live, the samples in that category are hidden. Samples can be included in enquiries and are identified as examples. Their prices and availability are illustrative.

## Accounts and dashboards

| Role | What the user can do |
| --- | --- |
| Guest | Browse, search, save favourites, manage a cart and send WhatsApp enquiries. |
| Customer | Edit a profile, save contact details, open the wishlist and cart, and view existing orders and shipment details. |
| Vendor | Edit a seller profile, submit products, manage stock, monitor listing status and update tracking for existing shipments. |
| Super Admin | Approve vendors, moderate products, review account and order data, filter reports and export order history as CSV. |

### Registration and sign-in

- Open `/dashboard` and choose **Create Account**. Enter a name, mobile number and a password of at least eight characters. Select Customer or Vendor.
- Customers may leave email blank. Vendors must provide both mobile and email. Registration signs the user in immediately.
- Existing users sign in with a registered mobile number or email and password. The dashboard opens according to the account role. The signed session cookie lasts up to seven days or until logout.
- Registration through the cart creates a customer account. Vendors should register through the seller link or the account page.

### Vendor and product approval

1. A new vendor account enters the Super Admin review queue. The vendor can edit their profile while waiting.
2. The Super Admin opens **Reviews**, checks the vendor details and approves the account.
3. The approved vendor selects **Add product** and enters a name, category, description, price, stock, optional original price, up to four photos and one video. A cover photo URL is also supported.
4. The product enters a separate review queue. The Super Admin checks the listing and approves it for publication.
5. The vendor can manage only their own products. Changing listing details sends the product back for approval. Updating stock through **Stock** takes effect directly.

| Listing status | Storefront behaviour |
| --- | --- |
| Pending | Hidden until the Super Admin approves the listing. |
| Live | Visible to shoppers. Stock determines whether the item can be added to the cart. |
| Paused | Hidden until resumed. If a listing is also pending, it still needs approval. |
| Deleted | Removed from the catalog and management lists. Historical order records are preserved. |

The Super Admin can also edit, pause, resume or remove sample listings. The vendor dashboard highlights products with five or fewer units remaining.

## Main pages

Paths below are relative to the running website. For local development, start at [localhost:3000](http://localhost:3000).

| Path | Purpose |
| --- | --- |
| `/` | Storefront, category filters and product search |
| `/?category=Beauty` | Example category page |
| `/?view=deals` | Discounted products |
| `/product/<id>` | Product details, image zoom and related items |
| `/?view=wishlist` | Saved products |
| `/checkout` | Cart and WhatsApp enquiry |
| `/dashboard` | Login, registration and role-based account dashboard |
| `/dashboard?role=vendor` | Seller entry point with Vendor preselected during registration |
| `/vendor-preview` | Read-only seller dashboard with sample data |
| `/admin` | Protected Super Admin dashboard |
| `/admin?section=reviews` | Vendor and product approval queue |
| `/admin?section=products` | Product management |
| `/admin?preview=1` | Demo admin dashboard with sample data and live changes disabled |
| `/about` and `/faqs` | Marketplace introduction and searchable help |
| `/policies/<slug>` | Privacy policy, disclaimer, terms of use and cookie policy |

## Local development

### Requirements

- Node.js 22 and npm. The project has been tested locally with Node.js 22.15.1.
- MongoDB running locally or a MongoDB Atlas connection.
- The complete project files, including `package.json` and `package-lock.json`.

### 1. Install dependencies

Run these commands from the project root.

```sh
npm ci
```

### 2. Configure the environment

Create a local `.env` file using `.env.example` as a guide. If you already have a working `.env`, keep it. Both the app and the seed script use `.env`.

```dotenv
MONGODB_URI=mongodb://127.0.0.1:27017/reyalo_market
JWT_SECRET="replace with a private random value"
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD="your password"
```

These values are examples. For Atlas, use your private connection string. Generate a separate random signing secret locally with the following command and store it only in your local environment.

```sh
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
```

Keep `.env`, database credentials, signing secrets and OTPs out of version control. Never paste real credentials into this README or the example environment file.

### 3. Seed an isolated development database, if needed

```sh
npm run seed
```

**Use the seed script only for local test data.** It creates the configured Super Admin and a demo vendor using the same configured password. It also inserts three demo products if the product collection is empty. Existing accounts are left unchanged. Changing `ADMIN_PASSWORD` in `.env` does not reset an existing account.

Skip this step when the database is already set up. Do not run it against a live store.

### 4. Start the website

```sh
npm run dev
```

Open [the storefront](http://localhost:3000) or [the account dashboard](http://localhost:3000/dashboard). Restart the development server after changing environment settings.

### Build and test

| Command | Purpose |
| --- | --- |
| `npm run build` | Build the Next.js application for production. |
| `npm start` | Start the production build after a successful build. |
| `node --experimental-test-module-mocks --test tests/listings.test.mjs` | Run isolated listing and approval tests with mocked database models. |

## Technical overview

The application uses Next.js 14 with the App Router, React 18, CSS Modules and Framer Motion. Mongoose connects to MongoDB. Account passwords are hashed with bcryptjs, and signed JWT sessions use an HTTP-only cookie.

| Area | Responsibility |
| --- | --- |
| `app/` | Storefront, product pages, cart, dashboards and informational pages |
| `app/api/` | Authentication, product management, shipment history and newsletter signup |
| `components/` | Shared navigation, footer, cart prompt and listing controls |
| `lib/` | Database models, authentication helpers, catalog rules, sample data and contact settings |
| `public/` | Branding, product imagery and decorative assets |
| `scripts/` | Development database seed script |
| `tests/` | Approval, ownership and listing lifecycle tests |

### API routes

| Endpoint | Methods | Purpose |
| --- | --- | --- |
| `/api/auth` | GET, POST, PUT, PATCH | Session lookup, registration, login, logout, profile updates and vendor approval |
| `/api/products` | GET, POST, PUT, PATCH, DELETE | Public catalog, listing submission, editing, stock updates, moderation and removal |
| `/api/products?manage` | GET | Vendor-owned inventory or the admin catalog, depending on the signed-in role |
| `/api/orders` | GET, PATCH | Existing confirmed orders and vendor shipment updates |
| `/api/newsletter` | POST | Save a newsletter signup email and subscription time |

## Configuration and current limits

- **WhatsApp** — Update the destination in `lib/contact.js`. Cart message formatting lives in `app/checkout/cart.js`.
- **Registration** — Contacts are not verified by OTP. On existing databases run `node --env-file=.env scripts/account-indexes.js` after retiring older builds to replace the legacy email index. The script preserves user documents. Set `NEXT_PUBLIC_SITE_URL` to the public website origin if the domain changes.
- **Order history** — Existing confirmed orders can still be tracked. WhatsApp enquiries do not populate order history or sales reports.
- **Newsletter** — The form stores subscriptions in MongoDB. Automatic campaign delivery is not connected.
- **Location** — The browser may ask for location permission. The current app does not save coordinates or send them to the server.
- **Policy pages** — Review the published policy text against actual business practices before launch.


## Direct UPI checkout

Vendor registration requires a store name, mobile, business address, city, state, postal PIN and email. Vendors do not enter a UPI ID.

Buy Now offers a WhatsApp enquiry or a UPI order. Signed-in customers can pay for one cart item or all available products with one QR. Each vendor has a separate shipment and payout. Samples only support enquiries. Signed-in customers reserve stock, pay the Super Admin using the QR or app link configured in `lib/upi.js` and submit the 12-digit UTR, payer name and amount. WhatsApp opens with a draft containing the order ID and last four UTR digits. The customer sends it manually.

Only submitted UTRs appear in the payment list. Cancelled and expired reservations stay out of the dashboards. The Super Admin verifies bank credit before approving fulfilment. Transfer the net amount to the vendor manually, then use **Record payout** to save the reference. This action does not move money. Earlier vendor-collected orders retain the original verification and commission process.

Use a MongoDB replica set with transactions and unique indexes. UPI_RESERVE_MINUTES defaults to 30. Unsubmitted holds are released on the next catalog or payment request after expiry. Contact support for late payments. Test with the intended merchant UPI app before live use.

## Search and product discovery

Set NEXT_PUBLIC_SITE_URL to the final HTTPS origin before building. The fallback is https://www.reyalomarket.in. Keep the production value consistent across builds. The SEO tab at /admin?section=seo is available to signed-in admins. Blank title and description fields use automatic text. Fixed titles must be updated manually when prices change.

1. In Search Console, choose the matching URL-prefix property. For HTML tag verification, paste only the content token into SEO → Homepage → Google verification token. Alternatively set GOOGLE_SITE_VERIFICATION on the server. DNS verification is independent.
2. Deploy, check /robots.txt and submit /sitemap.xml. Only active real listings and collections with real products appear alongside public informational pages. Search results, samples, private pages and empty collections request no indexing.
3. Check a live product in Google Rich Results Test. Older product IDs and category query links redirect to the named URLs. Keep those redirects when sharing older links.
4. For Merchant Center, use /merchant.xml as a scheduled product feed after verifying the domain. Check identifiers, brand, shipping, returns, country and category requirements in the account before opting into listings. The feed does not invent identifiers.
5. Optional GA4 is disabled until NEXT_PUBLIC_GA_ID is set at build time and a visitor opts in on /policies/cookie-policy. Turn off automatic form and site-search measurement in the property to avoid extra data collection. Purchase events require a submitted order followed by a verified status viewed in the same browser on the customer dashboard or order page. Offline approvals without a return visit will not be counted. Use the admin payments ledger for reconciliation.

Run node scripts/web-assets.mjs after replacing the catalog, category or authentication background PNGs. Run node --experimental-test-module-mocks --test tests/*.test.mjs for the automated checks.

## Business tools and referral previews

See the [customer, vendor and Super Admin guide](BUSINESS.md) for setup, returns, test balances, CSV reports, notifications and security. Reward entries have no cash value.

### Vendor photo review

New vendor applications require both sides of a masked Aadhaar or voter ID, a PAN front photo and consent. Photos are for manual review only. The app does not mask numbers or authenticate documents. Never use real identity documents for testing.

Set a strong, private VENDOR_DOCUMENT_KEY in the deployment environment before accepting applications. Without it, the app derives a separate encryption key from JWT_SECRET. Keep the selected secret stable across deployments. Changing it while applications are pending makes their photos unreadable and requires a decline and resubmission.

Use Admin → Vendors → Details to open each photo. Approval and decline remove the encrypted photos from the active user record. Declined applicants can resubmit from their profile. Existing approved vendors keep their access. Database backups have separate retention settings.

### Manual cash withdrawals

Open Admin → Business → Cash Wallet, choose a customer, then enter an adjustment amount and reason. Only manual cash entries are redeemable. Preview earnings, simulated tax and repurchase credit remain separate.

Customers use My rewards → Wallet to request a withdrawal using their UPI ID and account holder name. The configured minimum defaults to ₹100. Only one pending or approved withdrawal is allowed at a time. Approval keeps the money on hold.

Before paying, check the latest status and recipient with the customer. Use one payout operator to avoid duplicate external transfers. Send the full amount manually, verify success in your bank or UPI app, then use Mark as Paid and enter the transfer reference. The site records the payment and does not send funds, verify bank credits or remit tax. If the transfer status is uncertain, reconcile it before retrying or rejecting. Reject only unpaid requests to release the hold.

### Product coupons

- Approved vendors open **Dashboard → My Coupons → Create coupon** and pick their own approved product. Choose a percentage or fixed rupees per item, minimum quantity, start and end dates (inclusive, India time), usage limits and optional cap. A zero cap means no maximum. Codes use 3–24 letters, numbers, hyphens or underscores and start with a letter or number.
- Super admins open **Products** and click a code under the price, or use **Coupons** to search by product, vendor or code. They can edit, pause and reactivate offers. Only the owning vendor can create or delete a coupon.
- Shoppers can copy or select a code on the product page or apply it in the delivery popup. Check the final total before creating a UPI order. Only one code applies to each product line. Different products in one cart can have different codes.
- Sellers fund the discount. The server calculates the reduced price and proportional BV at reservation. Fixed discounts are per unit. Caps apply across the product line and are rounded down to equal whole paise per unit for consistent returns. Commission, payment, returns and rewards use the saved order values.
- Each eligible order uses one slot per applied coupon regardless of quantity. Unpaid, unexpired reservations and payments under review hold a slot. Cancelled, expired and rejected orders release it. Verified use remains counted after returns. Discount totals show original verified orders before returns. Editing or removing a code does not change reserved orders.
