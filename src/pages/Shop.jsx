import { useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import CategoryIcon from "../components/CategoryIcon";
import CategoryShowcase from "../components/CategoryShowcase";
import EmptyState from "../components/EmptyState";
import Icon from "../components/Icons";
import ProductCard from "../components/ProductCard";
import { useCategories } from "../context/CategoriesContext";
import { useLanguage } from "../context/LanguageContext";
import { useProducts } from "../context/ProductsContext";
import { useStoreSettings } from "../context/StoreSettingsContext";
import { discountPercent } from "../lib/format";
import {
  APPAREL_SIZES,
  MOBILE_PRICE_BUCKETS,
  PRICE_BUCKETS,
  priceBucketMatches,
  retailMode,
  subcategoryVisual,
  uniqueBrands,
} from "../lib/retail";
import { useSeo } from "../lib/seo";
import { findSubcategory, productMatchesSubcategory } from "../lib/subcategories";
import { readVisualResults } from "../lib/visualSearch";

export default function Shop() {
  const { visibleProducts: products } = useProducts();
  const { deliveryEnabled } = useStoreSettings();
  const { categories, getCategory } = useCategories();
  const { t, categoryName, categoryBlurb } = useLanguage();
  const [params, setParams] = useSearchParams();

  const sortOptions = [
    { value: "popular", label: t("shop.sortPopular") },
    { value: "price-low", label: t("shop.sortPriceLow") },
    { value: "price-high", label: t("shop.sortPriceHigh") },
    { value: "discount", label: t("shop.sortDiscount") },
    { value: "rating", label: t("shop.sortRating") },
  ];

  const categoryId = params.get("category") || "all";
  const query = (params.get("q") || "").trim();
  const area = (params.get("area") || "").trim();
  const subParam = (params.get("sub") || "").trim();
  const sort = params.get("sort") || "popular";
  const offersOnly = params.get("offers") === "1";
  const travellerOnly = params.get("traveller") === "1";
  const category = getCategory(categoryId);
  const subcategories = category?.subcategories || [];
  const activeSub = findSubcategory(subcategories, subParam);
  const mode = retailMode(categoryId);
  const priceBuckets = mode?.mode === "electronics" ? MOBILE_PRICE_BUCKETS : PRICE_BUCKETS;

  const seo = useMemo(() => {
    if (area) {
      return {
        title: `Shop near me in ${area} - Grocery, Shopping, Hotel & Property`,
        description: `Shop Shravasti serves customers in ${area} and nearby towns with groceries, clothes, pooja items, souvenirs, hotel booking and real estate enquiries. Order online from Katra Bazar, Shravasti.`,
        path: `/shop?area=${encodeURIComponent(area)}`,
      };
    }
    if (categoryId === "hotel") {
      return {
        title: "Hotel & Travel Booking in Shravasti, Ikauna",
        description: "Book hotels, dharamshalas, taxis and travel in Shravasti, Ikauna, Bhinga, Balrampur and Bahraich with Shop Shravasti. Local help for visitors to Shravasti.",
        path: "/shop?category=hotel",
      };
    }
    if (categoryId === "realestate") {
      return {
        title: "Real Estate & Property in Shravasti, Ikauna, Balrampur",
        description: "Find homes, land, plots and shops for sale or rent in Shravasti, Ikauna, Bhinga, Balrampur and Bahraich. Contact Shop Shravasti for local property enquiries.",
        path: "/shop?category=realestate",
      };
    }
    if (mode && category) {
      const descriptions = {
        grocery: deliveryEnabled
          ? 'Order groceries, staples, snacks, dairy and daily essentials online from Shop Shravasti. Fast local delivery in Shravasti, Ikauna, Bhinga, Balrampur and Bahraich.'
          : 'Shop groceries, staples, snacks, dairy and daily essentials at Shop Shravasti. Store pickup in Katra Bazar, Shravasti.',
        fashion: deliveryEnabled
          ? 'Shop cotton sarees, kurtas, shirts, kidswear and handloom clothing at Shop Shravasti. Local delivery and easy size exchange in Shravasti and nearby towns.'
          : 'Shop cotton sarees, kurtas, shirts, kidswear and handloom clothing at Shop Shravasti. Store pickup and easy size exchange in Katra Bazar.',
        electronics: 'Buy smartphones, feature phones, earbuds, chargers, power banks, smartwatches and home appliances with warranty from Shop Shravasti, Shravasti.',
      };
      return {
        title: `${category.name} Online in Shravasti, Ikauna & Nearby`,
        description: descriptions[mode.mode],
        path: `/shop?category=${encodeURIComponent(categoryId)}`,
      };
    }
    if (activeSub && category) {
      return {
        title: categoryId === "realestate"
          ? `${activeSub.name} in Shravasti, Ikauna & Balrampur - Property`
          : `${activeSub.name} in ${category.name} - Shravasti, Ikauna & Nearby`,
        description: categoryId === "realestate"
          ? `Explore ${activeSub.name} in Shravasti, Ikauna, Bhinga, Balrampur and Bahraich on Shop Shravasti. Verified listings, transparent prices, site visits and paperwork support.`
          : `Buy ${activeSub.name} from the ${category.name} collection at Shop Shravasti. ${deliveryEnabled ? 'Local delivery and pickup' : 'Store pickup'} in Shravasti, Ikauna, Bhinga, Balrampur and Bahraich.`,
        path: `/shop?category=${encodeURIComponent(categoryId)}&sub=${encodeURIComponent(activeSub.id)}`,
      };
    }
    if (query) {
      return {
        title: `Buy ${query} in Shravasti`,
        description: `Search results for ${query} on Shop Shravasti. Order local essentials in Shravasti, Ikauna, Bhinga, Balrampur and Bahraich.`,
        path: `/shop?q=${encodeURIComponent(query)}`,
      };
    }
    if (category) {
      return {
        title: `${category.name} in Shravasti, Ikauna & Nearby`,
        description: `Buy ${category.name.toLowerCase()} from Shop Shravasti. ${deliveryEnabled ? 'Local delivery and pickup' : 'Store pickup'} in Shravasti, Ikauna, Bhinga, Balrampur and Bahraich. ${category.blurb || ""}`,
        path: `/shop?category=${categoryId}`,
      };
    }
    return {
      title: "Shop Online in Shravasti - Grocery, Clothes, Pooja, Hotel & Real Estate",
      description: "Browse Shop Shravasti for groceries, snacks, clothing, pooja items, souvenirs, hotel booking and real estate in Shravasti, Ikauna, Bhinga, Balrampur and Bahraich.",
      path: "/shop",
    };
  }, [categoryId, category, query, area, activeSub, mode, deliveryEnabled]);

  useSeo(seo);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(params);
    if (key === "category") {
      ["sub", "price", "size", "brand", "rating4", "veg", "txn", "bhk", "postedBy"].forEach(
        (name) => next.delete(name),
      );
    }
    if (!value || value === "all" || value === "popular") next.delete(key);
    else next.set(key, value);
    setParams(next);
  };

  const toggleParam = (key) => {
    const next = new URLSearchParams(params);
    if (next.get(key) === "1") next.delete(key);
    else next.set(key, "1");
    setParams(next);
  };

  const selectSubcategory = (sub) => {
    const next = new URLSearchParams(params);
    if (!sub) next.delete("sub");
    else if (categoryId !== "all") next.set("category", categoryId);
    if (sub) next.set("sub", sub.id);
    setParams(next);
  };

  const propertyMode = categoryId === "realestate";
  const txn = params.get("txn") || "all"; // Buy | Rent | all
  const bhk = params.get("bhk") || "all";
  const postedBy = params.get("postedBy") || "all";
  const priceBucket = params.get("price") || "all";
  const sizeFilter = params.get("size") || "all";
  const brandFilter = params.get("brand") || "all";
  const rating4 = params.get("rating4") === "1";
  const vegOnly = params.get("veg") === "1";
  const visualToken = params.get("visual") || "";
  const visualData = useMemo(() => readVisualResults(visualToken), [visualToken]);
  const visualOrder = useMemo(
    () => new Map((visualData?.ids || []).map((id, index) => [id, index])),
    [visualData],
  );

  const categoryProducts = useMemo(
    () => products.filter((p) => categoryId === "all" || p.category === categoryId),
    [products, categoryId],
  );
  const brands = useMemo(() => uniqueBrands(categoryProducts), [categoryProducts]);

  const filtered = useMemo(() => {
    let list = [...products];
    if (categoryId !== "all") {
      list = list.filter((product) => product.category === categoryId);
    }
    if (activeSub) {
      list = list.filter((product) =>
        productMatchesSubcategory(product, activeSub, getCategory),
      );
    }
    if (propertyMode && txn !== "all") {
      list = list.filter((p) => (p.transactionType || "Buy") === txn);
    }
    if (propertyMode && bhk !== "all") {
      list = list.filter((p) => (p.bhk || "").toLowerCase().includes(bhk.toLowerCase()));
    }
    if (propertyMode && postedBy !== "all") {
      list = list.filter((p) => (p.postedBy || "Owner") === postedBy);
    }
    if (mode && priceBucket !== "all") {
      list = list.filter((p) => priceBucketMatches(p.price, priceBucket, priceBuckets));
    }
    if (mode?.mode === "fashion" && sizeFilter !== "all") {
      list = list.filter((p) =>
        (p.sizes || []).some((s) => s.toLowerCase() === sizeFilter.toLowerCase()),
      );
    }
    if (mode && brandFilter !== "all") {
      list = list.filter((p) => String(p.brand || "") === brandFilter);
    }
    if (mode && rating4) {
      list = list.filter((p) => Number(p.rating) >= 4);
    }
    if (mode?.mode === "grocery" && vegOnly) {
      list = list.filter((p) => (p.foodType || "Veg") === "Veg");
    }
    if (query) {
      const needle = query.toLowerCase();
      list = list.filter((product) => {
        const cat = getCategory(product.category);
        const name = cat?.name || "";
        const subs = (cat?.subcategories || []).map((sub) => sub.name).join(" ");
        const hay = [
          product.name, product.unit, product.desc, product.colour,
          product.propertyType, product.bhk, product.area, product.furnishing,
          product.possession, product.postedBy, product.brand, product.fabric,
          product.modelNumber, product.ramStorage, product.pattern, product.occasion,
          product.foodType, name, subs,
        ].filter(Boolean).join(" ").toLowerCase();
        return hay.includes(needle);
      });
    }
    if (offersOnly) {
      list = list.filter((product) => discountPercent(product.price, product.mrp) > 0);
    }
    if (travellerOnly) {
      list = list.filter((product) => product.traveller);
    }
    if (visualOrder.size > 0) {
      list = list.filter((product) => visualOrder.has(product.id));
    }

    if (visualOrder.size > 0 && sort === "popular") {
      list.sort((a, b) => visualOrder.get(a.id) - visualOrder.get(b.id));
    } else switch (sort) {
      case "price-low":
        list.sort((a, b) => a.price - b.price);
        break;
      case "price-high":
        list.sort((a, b) => b.price - a.price);
        break;
      case "discount":
        list.sort((a, b) => discountPercent(b.price, b.mrp) - discountPercent(a.price, a.mrp));
        break;
      case "rating":
        list.sort((a, b) => b.rating - a.rating);
        break;
      default:
        list.sort((a, b) => Number(b.popular || 0) - Number(a.popular || 0));
    }

    list.sort((a, b) => Number(b.stock > 0) - Number(a.stock > 0));
    return list;
  }, [products, categoryId, query, activeSub, sort, offersOnly, travellerOnly, visualOrder, propertyMode, txn, bhk, postedBy, mode, priceBuckets, priceBucket, sizeFilter, brandFilter, rating4, vegOnly, getCategory]);

  const clearFilters = () => setParams(new URLSearchParams());
  const hasFilters = categoryId !== "all" || query || area || activeSub || offersOnly || travellerOnly || visualOrder.size > 0 || sort !== "popular" || txn !== "all" || bhk !== "all" || postedBy !== "all" || priceBucket !== "all" || sizeFilter !== "all" || brandFilter !== "all" || rating4 || vegOnly;

  return (
    <>
      <div className="page-banner">
        <div className="container">
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <Link to="/">{t("shop.home")}</Link>
            <span aria-hidden="true">/</span>
            <span>{activeSub ? activeSub.name : category ? categoryName(category) : t("shop.allProducts")}</span>
          </nav>
          <div className="page-banner__row">
            <div>
              <h1>
                {visualOrder.size > 0
                  ? t("visual.similar")
                  : activeSub
                    ? activeSub.name
                    : area
                      ? `Shopping in ${area}`
                      : query
                        ? t("shop.resultsFor", { query })
                        : category
                          ? categoryName(category)
                          : t("shop.fullShelf")}
              </h1>
              {visualData?.preview && (
                <div className="visual-shop-preview">
                  <img src={visualData.preview} alt={t("visual.yourPhoto")} />
                  <span>
                    <Icon name="camera" size={14} /> {t("visual.yourPhoto")}
                  </span>
                </div>
              )}
              <p>
                {visualOrder.size > 0
                  ? t("visual.resultCount", { count: filtered.length })
                  : activeSub
                  ? propertyMode
                    ? `${activeSub.name} in Shravasti, Ikauna, Bhinga, Balrampur and Bahraich. Verified listings with transparent pricing, site visits and registry support from Shop Shravasti.`
                    : `${activeSub.name} from the ${categoryName(category)} collection at Shop Shravasti. ${deliveryEnabled ? 'Available for local delivery and pickup' : 'Available for store pickup'} in Shravasti, Ikauna, Bhinga, Balrampur and Bahraich.`
                  : area
                    ? `Shop Shravasti brings grocery, clothing, pooja essentials, souvenirs, hotel booking and real estate enquiries to ${area} and nearby areas from Katra Bazar, Shravasti.`
                    : category
                      ? categoryBlurb(category)
                      : t("shop.allBlurb")}
              </p>
            </div>
            <span className="page-banner__count">
              {filtered.length === 1
                ? t("shop.itemOne", { count: filtered.length })
                : t("shop.items", { count: filtered.length })}
            </span>
          </div>
        </div>
      </div>

      <div className="container shop-layout section section--flush">
        <aside className="shop-sidebar" aria-label="Product filters">
          <div className="filter-block">
            <h2>{t("shop.categories")}</h2>
            <ul className="filter-list">
              <li>
                <button
                  type="button"
                  className={categoryId === "all" ? "is-active" : ""}
                  onClick={() => updateParam("category", "all")}
                >
                  <span aria-hidden="true">🛍️</span> {t("shop.allProducts")}
                  <small>{products.length}</small>
                </button>
              </li>
              {categories.map((item) => {
                const count = products.filter((p) => p.category === item.id).length;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      className={categoryId === item.id ? "is-active" : ""}
                      onClick={() => updateParam("category", item.id)}
                    >
                      <CategoryIcon category={item} className="filter-list__icon" />{" "}
                      {categoryName(item)}
                      <small>{count}</small>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {propertyMode && (
            <div className="filter-block re-filter-block">
              <h2>Property search</h2>
              <div className="re-txn-toggle" role="group" aria-label="Transaction type">
                {["all", "Buy", "Rent"].map((v) => (
                  <button
                    key={v}
                    type="button"
                    className={txn === v ? "is-active" : ""}
                    onClick={() => updateParam("txn", v)}
                  >
                    {v === "all" ? "All" : v}
                  </button>
                ))}
              </div>
              <label className="re-filter-field">
                <span>BHK / Type</span>
                <select value={bhk} onChange={(e) => updateParam("bhk", e.target.value)}>
                  <option value="all">Any</option>
                  <option value="1 BHK">1 BHK</option>
                  <option value="2 BHK">2 BHK</option>
                  <option value="3 BHK">3 BHK</option>
                  <option value="4 BHK">4+ BHK</option>
                  <option value="Plot">Plot / Land</option>
                  <option value="Commercial">Commercial</option>
                  <option value="PG">PG / Hostel</option>
                </select>
              </label>
              <label className="re-filter-field">
                <span>Posted by</span>
                <select value={postedBy} onChange={(e) => updateParam("postedBy", e.target.value)}>
                  <option value="all">Anyone</option>
                  <option value="Owner">Owner</option>
                  <option value="Dealer">Dealer</option>
                  <option value="Builder">Builder</option>
                </select>
              </label>
            </div>
          )}

          {mode && (
            <div className="filter-block retail-filter-block">
              <h2>
                {mode.mode === "grocery"
                  ? "Shop by budget"
                  : mode.mode === "electronics"
                    ? "Mobile price range"
                    : "Filters"}
              </h2>
              <div className="retail-chip-group" role="group" aria-label="Price range">
                {priceBuckets.map((bucket) => (
                  <button
                    key={bucket.value}
                    type="button"
                    className={`retail-chip${priceBucket === bucket.value ? " is-active" : ""}`}
                    onClick={() => updateParam("price", priceBucket === bucket.value ? "all" : bucket.value)}
                  >
                    {bucket.label}
                  </button>
                ))}
              </div>

              {mode.mode === "fashion" && (
                <>
                  <h3 className="retail-filter-title">Size</h3>
                  <div className="retail-chip-group" role="group" aria-label="Size">
                    {APPAREL_SIZES.map((option) => (
                      <button
                        key={option}
                        type="button"
                        className={`retail-chip${sizeFilter === option ? " is-active" : ""}`}
                        onClick={() => updateParam("size", sizeFilter === option ? "all" : option)}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                </>
              )}

              {brands.length > 0 && (
                <>
                  <h3 className="retail-filter-title">Brand</h3>
                  <div className="retail-brand-list">
                    {brands.map((brand) => (
                      <label key={brand} className="check-row">
                        <input
                          type="radio"
                          name="brand"
                          checked={brandFilter === brand}
                          onChange={() => updateParam("brand", brandFilter === brand ? "all" : brand)}
                        />
                        <span>{brand}</span>
                      </label>
                    ))}
                  </div>
                </>
              )}

              <label className="check-row">
                <input
                  type="checkbox"
                  checked={rating4}
                  onChange={() => toggleParam("rating4")}
                />
                <span>4★ &amp; above</span>
              </label>
              {mode.mode === "grocery" && (
                <label className="check-row">
                  <input type="checkbox" checked={vegOnly} onChange={() => toggleParam("veg")} />
                  <span>Veg only</span>
                </label>
              )}
            </div>
          )}

          {subcategories.length > 0 && (
            <div className="filter-block">
              <h2>
                {propertyMode
                  ? "Property type"
                  : mode
                    ? mode.mode === "grocery"
                      ? "Grocery aisles"
                      : mode.mode === "fashion"
                        ? "Clothing types"
                        : "Electronics categories"
                    : "Sub categories"}
              </h2>
              <ul className="filter-list">
                <li>
                  <button
                    type="button"
                    className={!activeSub ? "is-active" : ""}
                    onClick={() => selectSubcategory(null)}
                  >
                    {(() => {
                      const v = subcategoryVisual(mode, { id: "all" });
                      return v.image ? (
                        <img
                          className="filter-list__icon filter-list__icon--image"
                          src={v.image}
                          alt=""
                          loading="lazy"
                          aria-hidden="true"
                        />
                      ) : (
                        <span aria-hidden="true">✦</span>
                      );
                    })()}{" "}
                    All {categoryName(category)}
                    <small>
                      {categoryProducts.length}
                    </small>
                  </button>
                </li>
                {subcategories.map((sub, index) => {
                  const count = products.filter((p) =>
                    productMatchesSubcategory(p, sub, getCategory),
                  ).length;
                  const visual = subcategoryVisual(mode, sub, index);
                  return (
                    <li key={sub.id}>
                      <button
                        type="button"
                        className={activeSub?.id === sub.id ? "is-active" : ""}
                        onClick={() => selectSubcategory(sub)}
                      >
                        {visual.image ? (
                          <img
                            className={`filter-list__icon filter-list__icon--image${visual.isBrandLogo ? " filter-list__icon--brand" : ""}`}
                            src={visual.image}
                            alt=""
                            loading="lazy"
                            aria-hidden="true"
                          />
                        ) : (
                          <span aria-hidden="true">{mode ? visual.emoji : "›"}</span>
                        )}{" "}
                        {sub.name}
                        <small>{count}</small>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          <div className="filter-block">
            <h2>{t("shop.refine")}</h2>
            <label className="check-row">
              <input type="checkbox" checked={offersOnly} onChange={() => toggleParam("offers")} />
              <span>{t("shop.onlyDiscount")}</span>
            </label>
            <label className="check-row">
              <input type="checkbox" checked={travellerOnly} onChange={() => toggleParam("traveller")} />
              <span>{t("shop.travellerFav")}</span>
            </label>
          </div>

          <div className="filter-note">
            <Icon name="leaf" size={18} />
            <p>
              {t("shop.cantFindA")} <a href="tel:+917895678378">+91 78956 78378</a>{" "}
              {t("shop.cantFindB")}
            </p>
          </div>
        </aside>

        <div className="shop-main">
          {mode && (
            <CategoryShowcase
              categoryId={categoryId}
              categoryName={categoryName(category)}
              subcategories={subcategories}
              activeSub={activeSub}
              productCount={categoryProducts.length}
            />
          )}
          <div className="shop-toolbar">
            <div className="shop-toolbar__left">
              <span className="muted small">{t("shop.showing", { count: filtered.length })}</span>
              {hasFilters && (
                <button type="button" className="text-button" onClick={clearFilters}>
                  {t("shop.clearAll")}
                </button>
              )}
            </div>
            <label className="sort-select">
              <span>{t("shop.sortBy")}</span>
              <select value={sort} onChange={(event) => updateParam("sort", event.target.value)}>
                {sortOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon="search"
              title={t("shop.emptyTitle")}
              text={t("shop.emptyText")}
              actionLabel={t("shop.clearFilters")}
              onAction={clearFilters}
            />
          ) : (
            <div className="product-grid product-grid--shop">
              {filtered.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
