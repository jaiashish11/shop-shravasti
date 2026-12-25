# Shop Shravasti — Local SEO & Custom Domain Setup

Live app (updated on every deploy): `https://shop-shravasti.web.app`
Target Google domain: `https://shopshravasti.ikauna.in`

## 1. What is already implemented in the app

- English + Hindi/local keyword metadata, canonical `https://shopshravasti.ikauna.in/...`, Open Graph and Twitter cards.
- Structured data (`application/ld+json`): `WebSite` with site search, `Store`/`GroceryStore`/`LocalBusiness` with NAP, geo, hours and service areas (Shravasti, Ikauna, Bhinga, Balrampur, Bahraich, Katra Bazar, Jamunaha, Jetavana), `FAQPage`, and dynamic `Product` offers on product pages.
- Crawlable local landing pages for hotels, real estate, every product category, live sub categories (`/shop?category=fashion&sub=saree`), and 8 areas (`/shop?area=Ikauna`, etc.).
- Visible local shopping/hotel/property guide, FAQ and NAP block on the homepage; internal "Shop near me" links in the footer.
- `public/robots.txt` blocks `/admin`, cart, checkout, login, signup, account, orders and order-success; points to `https://shopshravasti.ikauna.in/sitemap.xml`.
- `public/sitemap.xml` lists 24 indexable URLs on `shopshravasti.ikauna.in`.

## 2. Connect `shopshravasti.ikauna.in` to Firebase Hosting (Cloudflare DNS)

Until this is done, Google will index the older Cloudflare copy instead of the live-updated app.

1. **Firebase Console → Project `shop-shravasti` → Hosting → Add custom domain** and enter `shopshravasti.ikauna.in`.
2. Copy the **TXT verification record** Firebase shows.
3. **Cloudflare dashboard → `ikauna.in` → DNS → Records**:
   - Add that TXT record with **Proxy status: DNS only** (grey cloud).
   - If `shopshravasti.ikauna.in` is attached to a **Cloudflare Pages** project (Workers & Pages → project → Custom domains), **remove that custom domain first** — a Pages custom domain overrides DNS.
   - Edit the `shopshravasti` record (or create one): set **CNAME** to `shop-shravasti.web.app` (or the A records Firebase provides) and set **Proxy status: DNS only** (grey cloud). Firebase must be able to issue and renew the SSL certificate directly; orange-cloud proxying will block SSL provisioning.
4. Back in Firebase, click **Verify**. Wait until the domain status shows **Connected** and HTTPS works (usually a few minutes, sometimes a few hours for SSL).
5. Test: open `https://shopshravasti.ikauna.in/` and confirm the page title is
   `Shop Shravasti | Online Shopping, Grocery, Hotel & Real Estate in Shravasti, Ikauna`
   and `view-source` contains `FAQPage` and `canonical` pointing to `shopshravasti.ikauna.in`.
   Also check `https://shopshravasti.ikauna.in/sitemap.xml` and `https://shopshravasti.ikauna.in/robots.txt`.

> Once connected, every future `npm run deploy` to Firebase automatically updates `shopshravasti.ikauna.in` — no duplicate hosting or manual re-uploads.

## 3. Get Google to index and rank the site

1. **Google Search Console** → Add property → **Domain** property `ikauna.in` (verifies via Cloudflare TXT) — this covers all subdomains and both http/https.
2. **Sitemaps** → submit `https://shopshravasti.ikauna.in/sitemap.xml`.
3. **URL Inspection** → request indexing for:
   - `https://shopshravasti.ikauna.in/`
   - `https://shopshravasti.ikauna.in/shop`
   - `https://shopshravasti.ikauna.in/shop?category=hotel`
   - `https://shopshravasti.ikauna.in/shop?category=realestate`
   - `https://shopshravasti.ikauna.in/shop?area=Ikauna`, `...area=Bhinga`, `...area=Balrampur`, `...area=Bahraich`
4. **Bing Webmaster Tools** → import from Google Search Console and submit the same sitemap.
5. **Google Business Profile**: create/verify the shop with exactly matching NAP:
   - Name: **Shop Shravasti** (Jaiswal Vastralaya / Jaiswal General Store)
   - Address: **Katra Bazar, Shravasti, Uttar Pradesh 271805**
   - Phone: **+91 78956 78378**
   - Website: **https://shopshravasti.ikauna.in**
   - Hours: **7:00 AM – 10:00 PM, all days**
   Add real store photos, categories (General Store / Grocery Store), and ask happy customers for reviews.
6. Keep NAP identical on Google Business Profile, Facebook/Instagram, WhatsApp Business and local listings. Add genuine local citations and share the site in Shravasti/Ikauna community groups.

Top positions for local searches depend on verified ownership, indexing, consistent NAP, reviews, and local relevance/authority — no code can guarantee a #1 Google ranking, but these steps give the site the best chance to appear for "shop near me in Shravasti/Ikauna/Bhinga/Balrampur/Bahraich", "shopping Shravasti", "hotel booking Shravasti" and "real estate Shravasti".
