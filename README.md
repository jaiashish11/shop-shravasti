# Shop Shravasti — श्रावस्ती की अपनी दुकान

A hyperlocal quick-commerce storefront for Shravasti, Uttar Pradesh — everyday
groceries, clothes, toys, pooja essentials and souvenirs for travellers, plus
hotel & travel bookings and real-estate listings, with a full store admin panel
and live order tracking.

Built with **React 18 + Vite 6** and deployed on **Firebase Hosting**.

- Storefront: https://shop-shravasti.web.app
- Admin panel: https://shop-shravasti.web.app/admin
- Installable Android PWA: open the store in Chrome and use **Install app**
- Capacitor Android project: `android/` (open with Android Studio)

---

## Features

### Customer storefront

- Bright **Flipkart-inspired theme** — signature blue header, white product
  cards, light-grey page background, yellow highlights, orange add-to-cart
  buttons and green discount / rating accents (Fraunces + Plus Jakarta Sans +
  Tiro Devanagari Hindi).
- 72 seeded products across 11 categories: grocery, snacks, dairy, beauty,
  home care, clothing, toys, pooja, Shravasti souvenirs, **Real Estate** and
  **Hotel & Travel Booking**.
- Real photographs for every category tile, header menu and filter list, sourced
  from CC-licensed Openverse images (credits in `public/categories/CREDITS.md`).
- Search, category filters, discounts, traveller favourites and sorting.
- Product detail pages with size selection, stock and offers.
- **Real Estate** listings for homes, plots, shops and farmland in Shravasti and
  nearby, with a WhatsApp enquiry / call-the-store flow instead of a cart.
- **Hotel & Travel Booking** for hotels, dharamshalas, taxis and guided tours,
  with a book-on-WhatsApp / call-the-store flow instead of a cart.
- Cart with quantity steppers, coupon codes (`WELCOME20`, `LOCAL50`) and a
  live bill (subtotal, delivery fee, savings).
- **Sign up / log in** with a 10-digit mobile number *or* email + password.
- **Guest checkout** without creating an account.
- Saved delivery addresses for signed-in customers.
- Cash on Delivery or UPI on delivery.
- Order history, order detail, one-click reorder and public tracking.
- **Track order** with just the order ID and checkout phone number — no login.
- Buddhist hero image from Shravasti, plus a **WhatsApp button** in the top bar,
  header and as a floating action button.
- **Visit the store** section and footer with the real Katra Bazar address and a
  Google Maps "Get directions" link.
- **Privacy policy and user data security** notice at the end of every page,
  with full pages at `/privacy` and `/data-security`, covering what is stored,
  why, who can see it and how to raise a grievance.
- **Language switcher** in the top bar for **English, हिन्दी, ไทย and සිංහල
  (Sri Lankan)**. The choice is remembered on the device; it translates the
  header, search, hero, home-page editorial copy, category grid labels, shop
  filters/sorting, product-card buttons and footer.
- **Installable app experience** — a modern app shell with a mobile bottom
  navigation bar, safe-area support, an install/update prompt, app shortcuts and
  an offline page cache. Website changes and seller updates reach the app on the
  next poll without reinstalling.
- Responsive layout for phones, tablets and desktop.

### Admin panel (`/admin`)

- Secure admin login with an 8-hour session.
- Dashboard: orders today, waiting action, delivered count, revenue, 7-day
  orders chart, status breakdown and low-stock watch.
- **Orders:** filter by status, search by ID/customer/phone/area, sort, CSV
  export and one-click accept.
- **Order detail:** customer and delivery info, items, bill, timeline,
  accept → packed → dispatch, rider/tracking entry, mark delivered, cancel with
  a customer-visible reason, print invoice, WhatsApp/SMS/email/copy tracking.
- **Seller panel:** a dedicated three-tab workspace.
  - *List a product* — name, category, colour/finish, description, selling
    price, MRP, stock, unit, sizes, emoji tile, **real photo upload** (or image
    URL), rating, offer badge and Bestseller / Traveller / New flags, with a
    live storefront preview. Uploaded photos are resized and compressed in the
    browser, published to the shared catalogue, and appear on the live site for
    every visitor within seconds.
  - *AI listing assistant* — a chat-style helper for sellers who are short on
    time. Type rough notes (for example, " Cotton kurta, pink, size M, ₹499 ");
    it drafts a clear product name, description, unit, price and badges, and
    can refine the draft when you ask for something shorter or more premium.
    Apply the draft to the form, then optionally search Wikimedia Commons for
    a suitable licensed photo; the chosen image is downloaded, compressed and
    stored with the product. The photographer and licence are credited on the
    public product page. The assistant runs on the device, so it needs no API
    key and does not send seller notes to an AI service.
  - *Orders* — every order with customer, phone, email (registered or guest),
    delivery address, colour/size items, totals, tracking and a note. Accept,
    mark packed, dispatch with rider details, mark delivered or cancel, plus
    WhatsApp, SMS and email sharing. An email-alert log records every attempt.
  - *Categories* — change the photo of any category used on the home page and
    menus, **add a new category**, rename a category (with its Hindi label and
    description), and move categories up or down to set their storefront order.
    Changes are **published to the live website for every visitor** through
    Firestore, so a photo uploaded from a phone appears on other devices and for
    customers. A sync badge shows whether the change is live, saving or waiting
    to retry. Every category, including the built-in ones, can also be
    **deleted**: the shared document is removed, the deletion is remembered in
    `ss_deleted_categories_v1` so it does not return after a refresh, and the
    visitor site updates on its next sync. **Reset to default categories**
    restores the original set.
- **Products:** add, edit and delete products, adjust stock, filter by category
  or stock level and reset the seed catalogue. Built-in seed products can be
  deleted permanently — deleted seed IDs are remembered so they do not return
  on reload (the **Reset seed** button restores them).
- **Customers:** registered accounts, guest order count, spend and last order.

### Order lifecycle

```
Placed → Accepted → Packed → Out for delivery → Delivered
                          ↘ Cancelled
```

When the store dispatches an order it records the delivery partner, tracking
ID, expected time and rider phone. Those details appear instantly on the
customer's tracking page and in their order timeline.

### Order and tracking notifications

- Placing an order automatically sends a **new-order alert to
  `SHOPSHRAVASTI@GMAIL.COM`** with the customer, phone, email, address, items,
  total and a tracking link.
- Dispatching (or cancelling) an order automatically emails the customer's
  registered address with the tracking/rider/cancellation details.
- Every attempt is written to the **Email alerts** log in the Seller panel.
- WhatsApp and SMS buttons open a pre-written message to the customer's number,
  so the seller can always deliver tracking from their own phone.
- Delivery uses [FormSubmit](https://formsubmit.co) keylessly by default.
  **The first email to a new address triggers a one-time confirmation message
  from FormSubmit** — open it and confirm, and later notifications arrive
  automatically. No account or API key is needed. Cold sends can take up to a
  minute; the Seller panel log records the outcome.
- For fully branded transactional email, set these environment variables at
  build time and the app switches to EmailJS automatically:

  ```bash
  VITE_EMAILJS_SERVICE_ID=service_xxx
  VITE_EMAILJS_TEMPLATE_ID=template_xxx
  VITE_EMAILJS_PUBLIC_KEY=xxxxxxxx
  ```

- Real SMS delivery needs a gateway (MSG91, Twilio, Fast2SMS). The current SMS
  button opens the phone's own SMS composer, which works on mobile without any
  provider account.

---

## Admin credentials

| Field    | Value          |
| -------- | -------------- |
| Username | `admin`        |
| Password | `Ashish@12356` |

The credentials live in `src/lib/admin.js`. The password is stored as a salted
SHA-256 hash — never as plain text. **Change the password hash before using this
for a real store.**

To generate a new hash in a browser console:

```js
const buf = await crypto.subtle.digest(
  'SHA-256',
  new TextEncoder().encode('shravasti::YOUR_NEW_PASSWORD'),
);
console.log([...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join(''));
```

Then replace `ADMIN_HASH` in `src/lib/admin.js`.

---

## Local-first data model

This demo has **no application server**. Accounts, carts and admin sessions are
stored in the browser's `localStorage` / `sessionStorage`, which makes it easy to
run and deploy with zero server cost. **Categories, products and orders are
shared:** they are published to small public Firestore collections so every
visitor sees the same catalogue, photos, orders and status timeline.

| Key               | Contents                                         |
| ----------------- | ------------------------------------------------ |
| `ss_users_v1`     | Customer accounts (passwords as salted hashes)   |
| `ss_session_v1`   | Signed-in customer session                       |
| `ss_products_v2`  | Local cache of the shared catalogue              |
| `ss_products_shared_v1` | Whether this device has synced products   |
| `ss_categories_v1` | Local cache of category names, photos and order |
| `ss_categories_shared_v1` | Whether this device has synced with Firestore |
| `ss_deleted_categories_v1` | Built-in category IDs deleted by the admin |
| `ss_language`     | Storefront language (`en`, `hi`, `th`, `si`)     |
| `ss_deleted_products_v1` | Seed product IDs deleted by the admin     |
| `ss_cart_v1`      | Shopping cart                                    |
| `ss_coupon_v1`    | Applied coupon                                   |
| `ss_orders_v1`    | Local cache of orders, statuses and timelines    |
| `ss_notifications_v1` | Log of store/customer email attempts         |
| `sessionStorage`  | Admin session (8-hour expiry)                    |

Shared data uses the Firestore **REST API** (no Firebase SDK) in
`src/lib/firestoreRest.js`, against the `shop-shravasti` project, `default`
database and the `categories`, `products` and `orders` collections. Products and
orders are stored as one JSON payload per document plus a sort/update timestamp.
A tiny `store/sync` document records the last change time of each collection and
is polled every 10 seconds (paused while the tab is hidden); when a device
publishes a change, other open tabs reload only that collection. This works on
mobile networks and restrictive proxies where the Firestore streaming SDK cannot
hold a socket open, so a seller's upload or new listing reaches visitors without
a refresh.

Reads are public; writes are limited to the expected document shape by
`firestore.rules` (the seller panel uses a local-only login, so the rules cannot
authenticate individual sellers). The local cache is used when Firestore is
unreachable, and the seller panel offers a retry. The web API key in
`firestoreRest.js` is a public Firebase client key, not a secret.

**Important:** customer accounts and carts are still per-browser. Orders,
products and categories are shared, so an order placed on a customer's phone
appears in the seller panel on the store's computer within a few seconds. For a
production store, add Firebase Authentication for customer accounts too. Order
creation, customer auth and admin actions are already isolated in `src/lib/`.
Notification sending is in `src/lib/notify.js`, so a server-side mail/SMS
integration can replace the browser calls without touching the UI.

---

## Getting started

Requirements: Node.js 18+ (tested on Node 26) and npm.

```bash
cd shop-shravasti
npm install
npm run dev        # http://localhost:5173
```

Production build and local preview:

```bash
npm run build
npm run preview    # http://localhost:4173
```

> On Windows PowerShell, if `npm` is blocked by the execution policy, run
> `cmd /c npm install` / `cmd /c npm run build`.

---

## Android app

There are two ways to use Shop Shravasti on an Android phone:

1. **Installable PWA (works immediately).** Open
   https://shop-shravasti.web.app in Chrome and choose **⋮ → Install app** /
   **Add to Home screen**. It behaves like a native app, has its own icon and
   splash, supports shortcuts (Shop, Track, Seller) and keeps an offline copy of
   the last visited pages. The footer also has an **Install app** button.
2. **Capacitor Android shell.** The `android/` folder is a complete Android
   Studio project. It loads the live website via `capacitor.config.json`, so the
   same catalogue, login, cart, checkout, tracking, AI assistant, seller panel
   and privacy pages are available inside the app. Because content is shared
   through Firestore, products/photos/orders added on the website appear on the
   phone within the normal ~10 second sync window — no APK rebuild needed.
3. **Direct APK download.** The gold banner’s **Get app** button downloads
   https://shop-shravasti.web.app/apk/shop-shravasti.bin (served as an APK with
   the filename `Shop-Shravasti.apk`). GitHub Actions rebuilds
   the APK from source and publishes it to the `apk-build` branch; the file is
   mirrored to Firebase Hosting so the phone gets a fast same-origin download.
   After a CI build, run `npm run apk:fetch` to copy that APK into `public/apk/`,
   then `npm run deploy:apk` to build and publish it. The service worker skips
   `/apk/` requests, so the download goes straight to the network.

### Build or open the APK project

The build machine used for this repository does not have Java or the Android
SDK, so APKs are built by `.github/workflows/build-android.yml` instead. On a
computer with Android Studio:

```bash
npm install
npm run app:sync      # build web assets + cap sync android
npm run app:open      # open android/ in Android Studio
```

In Android Studio, choose a connected device and press **Run**, or use
**Build → Generate Signed Bundle / APK** for an installable APK. For a local
USB device without Android Studio:

```bash
npm run app:run
```

To change the app icon colours or artwork, edit
`public/icon.svg` / `scripts/generate-icons.ps1` and run `npm run icons`, then
`npm run app:sync`.

### How updates reach the app

- **Catalogue, orders, categories:** Polled from Firestore by the shared React
  code; changes from the seller panel or another device appear without refresh.
- **UI and code:** The PWA service worker is network-first for our own HTML and
  assets, so a Firebase Hosting deploy is picked up on the next visit; the app
  offers a **Reload** button when a new version is ready. The Capacitor shell
  loads the live URL, so it gets the new UI without an APK update too.
- **Offline:** The app shell and recently visited pages are cached locally by
  `public/sw.js`. Firestore, Google Fonts and other cross-origin requests are
  never cached by the service worker.

---

## Deploying to Firebase

The project is already linked to the Firebase project `shop-shravasti`
(`.firebaserc`). Firebase Hosting serves `dist/` with SPA rewrites so deep
links such as `/admin/orders` work.

```bash
npx firebase-tools login          # once
cmd /c npx firebase-tools deploy --only hosting
```

or:

```bash
npm run deploy
```

Firestore rules are versioned in `firestore.rules` and referenced by
`firebase.json`. After editing them, deploy with:

```bash
cmd /c npx firebase-tools deploy --only firestore:rules
```

The live site is served at **https://shop-shravasti.web.app**.

---

## Project structure

```
shop-shravasti/
├─ android/                 Capacitor Android Studio project
├─ public/
│  ├─ categories/           real category photos + CREDITS.md
│  ├─ icons/                PWA and Android launcher icons
│  ├─ favicon.svg
│  ├─ icon.svg
│  ├─ manifest.webmanifest  installable PWA metadata and shortcuts
│  ├─ sw.js                 network-first app-shell service worker
│  └─ buddhaimage.jpg
├─ scripts/
│  └─ generate-icons.ps1    regenerates PWA/Android launcher icons
├─ src/
│  ├─ components/           shared UI (header, footer, cards, timeline…)
│  │  ├─ admin/             AdminLayout, AdminLogin
│  │  ├─ AiListingAssistant.jsx  seller listing-draft chat and photo picker
│  │  ├─ AppPrompt.jsx      install + service-worker update prompt
│  │  └─ BottomNav.jsx      mobile app-style navigation
│  ├─ context/              Auth, Categories, Language, Products, Cart, Toast providers
│  ├─ data/                 categories, store info, seed products
│  ├─ i18n/                 English, Hindi, Thai and Sinhala storefront strings
│  ├─ lib/                  storage, auth, admin, orders, pricing, format, notify,
│  │                       catalogApi, firestoreRest, listingAssistant, photoSearch
│  ├─ pages/                storefront pages (including Legal: privacy + data security)
│  │  └─ admin/             Dashboard, Seller, Orders, OrderDetail, Products, Customers
│  ├─ styles/               base, layout, shop, admin, flipkart + app-shell CSS
│  ├─ App.jsx               route map
│  └─ main.jsx              providers, styles + service worker registration
├─ capacitor.config.json    Android app id/name + live-site URL
├─ firebase.json
├─ firestore.rules
├─ .firebaserc
├─ index.html
└─ vite.config.js
```

---

## Notes

- Store contact details live in `src/data/store.js`:
  phone **+91 78956 78378**, WhatsApp **+91 78956 78378**, email
  **SHOPSHRAVASTI@GMAIL.COM** and address **Jaiswal Vastralaya, Jaiswal General
  Store, Katra Bazar, Shravasti 271805, Uttar Pradesh, India**.
- The hero photo is `public/buddhaimage.jpg`; replace it with another image
  (roughly square works best) if needed.
- Payments are collected on delivery; no payment gateway is connected.
- Testimonials and ratings are seeded sample content.
- To clear all local demo data, run `localStorage.clear()` in the browser
  console on the site (this also removes the catalogue and accounts).
- Product photos uploaded in the Seller/Products forms are resized to at most
  1000 px and compressed to roughly 140 KB (JPEG) before being stored as a data
  URL in `ss_products_v2`. Because `localStorage` is limited to a few MB per
  browser, keep uploaded photos product-sized and avoid uploading dozens of
  large photos in one browser.
- The Flipkart-inspired theme is applied through the design tokens plus
  `src/styles/flipkart.css` (loaded last), with real category photos in
  `public/categories/` and the image pipeline in `src/lib/image.js` +
  `src/components/ImageField.jsx`.
- Seed categories live in `src/data/categories.js`; changes made in **Seller
  panel → Categories** are stored in `ss_categories_v1` and published to the
  shared `categories` collection in Firestore, so they apply to every browser.
  The same screen can delete any category (including a built-in one) or reset
  all categories to their defaults.
- The AI listing assistant drafts copy locally in `src/lib/listingAssistant.js`
  and searches Wikimedia Commons through `src/lib/photoSearch.js`. Commons
  images keep their author/licence credit in `imageCredit` / `imageCreditUrl`
  on the product and are shown on the public product detail page.
- Privacy and data-security notices live in `src/pages/Legal.jsx` and are linked
  from the footer of every page at `/privacy` and `/data-security`. The site
  uses only essential browser storage (cart, language, sessions and caches),
  no advertising/analytics cookies, and never stores card or UPI PIN details.
- The language switcher lives in the top announcement bar. Translations are in
  `src/i18n/translations.js` and the choice persists in `ss_language`. Product
  names and descriptions remain as the seller typed them; the 11 seed category
  names and blurbs include translations, while custom categories fall back to
  their seller-entered text.
- Seeded Real Estate and Hotel & Travel listings live at the end of
  `src/data/products.js` and can be edited or removed from the admin panel like
  any other product.
- The installable PWA and Capacitor app use the same privacy/data-security
  notice as the website (`/privacy` and `/data-security`).
