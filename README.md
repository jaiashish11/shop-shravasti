# Shop Shravasti — श्रावस्ती की अपनी दुकान

A hyperlocal quick-commerce storefront for Shravasti, Uttar Pradesh — everyday
groceries, clothes, toys, pooja essentials and souvenirs for travellers, with a
full store admin panel and live order tracking.

Built with **React 18 + Vite 6** and deployed on **Firebase Hosting**.

- Storefront: https://shop-shravasti.web.app
- Admin panel: https://shop-shravasti.web.app/admin

---

## Features

### Customer storefront

- Modern cream / wine / gold theme with a traditional Shravasti touch
  (Fraunces + Plus Jakarta Sans + Tiro Devanagari Hindi).
- 64 seeded products across 9 categories: grocery, snacks, dairy, beauty,
  home care, clothing, toys, pooja and Shravasti souvenirs.
- Search, category filters, discounts, traveller favourites and sorting.
- Product detail pages with size selection, stock and offers.
- Cart with quantity steppers, coupon codes (`WELCOME20`, `LOCAL50`) and a
  live bill (subtotal, delivery fee, savings).
- **Sign up / log in** with a 10-digit mobile number *or* email + password.
- **Guest checkout** without creating an account.
- Saved delivery addresses for signed-in customers.
- Cash on Delivery or UPI on delivery.
- Order history, order detail, one-click reorder and public tracking.
- **Track order** with just the order ID and checkout phone number — no login.
- Responsive layout for phones, tablets and desktop.

### Admin panel (`/admin`)

- Secure admin login with an 8-hour session.
- Dashboard: orders today, waiting action, delivered count, revenue, 7-day
  orders chart, status breakdown and low-stock watch.
- **Orders:** filter by status, search by ID/customer/phone/area, sort, CSV
  export and one-click accept.
- **Order detail:** customer and delivery info, items, bill, timeline,
  accept → packed → dispatch, rider/tracking entry, mark delivered, cancel with
  a customer-visible reason, print invoice, WhatsApp/email/copy tracking.
- **Products:** add, edit and delete products, adjust stock, filter by category
  or stock level and reset the seed catalogue.
- **Customers:** registered accounts, guest order count, spend and last order.

### Order lifecycle

```
Placed → Accepted → Packed → Out for delivery → Delivered
                          ↘ Cancelled
```

When the store dispatches an order it records the delivery partner, tracking
ID, expected time and rider phone. Those details appear instantly on the
customer's tracking page and in their order timeline.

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

This demo has **no backend**. Everything is stored in the browser's
`localStorage` / `sessionStorage`, which makes it easy to run and deploy with
zero server cost:

| Key               | Contents                                         |
| ----------------- | ------------------------------------------------ |
| `ss_users_v1`     | Customer accounts (passwords as salted hashes)   |
| `ss_session_v1`   | Signed-in customer session                       |
| `ss_products_v2`  | Catalogue (seeded, then editable in admin)       |
| `ss_cart_v1`      | Shopping cart                                    |
| `ss_coupon_v1`    | Applied coupon                                   |
| `ss_orders_v1`    | Orders, statuses, tracking and timelines         |
| `sessionStorage`  | Admin session (8-hour expiry)                    |

**Important:** because storage is per-browser and per-device, an order placed
on a customer's phone is not visible in the admin panel on the store's computer.
For a production multi-device store, move products, users and orders to
Firebase Firestore / Authentication or another backend. Order creation,
customer auth and admin actions are already isolated in `src/lib/`.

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

The live site is served at **https://shop-shravasti.web.app**.

---

## Project structure

```
shop-shravasti/
├─ public/
│  └─ favicon.svg
├─ src/
│  ├─ components/           shared UI (header, footer, cards, timeline…)
│  │  └─ admin/             AdminLayout, AdminLogin
│  ├─ context/              Auth, Products, Cart, Toast providers
│  ├─ data/                 categories, store info, seed products
│  ├─ lib/                  storage, auth, admin, orders, pricing, format
│  ├─ pages/                storefront pages
│  │  └─ admin/             Dashboard, Orders, OrderDetail, Products, Customers
│  ├─ styles/               base, layout, shop, admin CSS
│  ├─ App.jsx               route map
│  └─ main.jsx              providers + style imports
├─ firebase.json
├─ .firebaserc
├─ index.html
└─ vite.config.js
```

---

## Notes

- Store phone, email and address in `src/data/store.js` and the footer are
  placeholders — replace them with the real details before launch.
- Payments are collected on delivery; no payment gateway is connected.
- Testimonials and ratings are seeded sample content.
- To clear all local demo data, run `localStorage.clear()` in the browser
  console on the site (this also removes the catalogue and accounts).
