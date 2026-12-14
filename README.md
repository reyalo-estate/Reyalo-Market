# Reyalo Market

Reyalo Market is a multi-vendor marketplace for everyday products. Shoppers browse listings, save favourites and send a cart enquiry through WhatsApp. Vendors manage their own inventory. A Super Admin reviews new vendors and product listings before they appear in the store.

**The cart supports WhatsApp enquiries.** Sending a cart message does not create an order, reserve stock or collect a payment. The shopper and seller confirm availability, delivery and final pricing in the conversation.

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

- Open `/dashboard` and choose **Create Account**. Enter a name, email and a password of at least eight characters. Select Customer or Vendor.
- In development, enter the six-digit registration code printed in the terminal running `npm run dev`. Codes expire after five minutes, allow five attempts and have a 30-second request cooldown.
- Existing users sign in with email and password. The dashboard opens according to the account role. The signed session cookie lasts up to seven days or until logout.
- Registration through the cart creates a customer account. Vendors should register through the seller link or the account page.

### Vendor and product approval

1. A new vendor account enters the Super Admin review queue. The vendor can edit their profile while waiting.
2. The Super Admin opens **Reviews**, checks the vendor details and approves the account.
3. The approved vendor selects **Add product** and enters a name, category, description, price, stock, optional original price and image URL.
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
- **Registration** — Terminal OTP delivery is development-only. Production registration is disabled until a delivery provider is configured.
- **Order history** — Existing confirmed orders can still be tracked. WhatsApp enquiries do not populate order history or sales reports.
- **Newsletter** — The form stores subscriptions in MongoDB. Automatic campaign delivery is not connected.
- **Location** — The browser may ask for location permission. The current app does not save coordinates or send them to the server.
- **Policy pages** — Review the published policy text against actual business practices before launch.


## Direct UPI checkout

Vendor registration requires a store name, mobile, business address, city, state, postal PIN and business UPI ID. Customers see the store name and location. Existing vendors should complete their profile before enabling direct checkout.

Buy Now offers a WhatsApp enquiry or a single-product UPI order. Samples only support enquiries. Signed-in customers reserve stock, pay the displayed vendor directly and submit the 12-digit UTR, payer name and amount. WhatsApp opens with a draft containing the order ID and last four UTR digits. The customer sends it manually.

Only submitted UTRs appear in the payment list. Cancelled and expired reservations stay out of the dashboards. The vendor checks the actual bank credit, then an admin approves the payment before fulfilment. A submitted reference alone does not release an order for fulfilment. The admin dashboard tracks a 5% commission on verified sales. Vendors pay this separately. Admin records receipt with a reference. There is no automatic deduction or refund.

Use a MongoDB replica set with transactions and unique indexes. UPI_RESERVE_MINUTES defaults to 30. Unsubmitted holds are released on the next catalog or payment request after expiry. Contact support for late payments. Test with the intended merchant UPI app before live use.
