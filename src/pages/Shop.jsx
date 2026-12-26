import { useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import EmptyState from "../components/EmptyState";
import CategoryIcon from "../components/CategoryIcon";
import Icon from "../components/Icons";
import ProductCard from "../components/ProductCard";
import { useCategories } from "../context/CategoriesContext";
import { useLanguage } from "../context/LanguageContext";
import { useProducts } from "../context/ProductsContext";
import { discountPercent } from "../lib/format";
import { useSeo } from "../lib/seo";
import { findSubcategory, productMatchesSubcategory } from "../lib/subcategories";

export default function Shop() {
  const { products } = useProducts();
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
    if (activeSub && category) {
      return {
        title: categoryId === "realestate"
          ? `${activeSub.name} in Shravasti, Ikauna & Balrampur - Property`
          : `${activeSub.name} in ${category.name} - Shravasti, Ikauna & Nearby`,
        description: categoryId === "realestate"
          ? `Explore ${activeSub.name} in Shravasti, Ikauna, Bhinga, Balrampur and Bahraich on Shop Shravasti. Verified listings, transparent prices, site visits and paperwork support.`
          : `Buy ${activeSub.name} from the ${category.name} collection at Shop Shravasti. Local delivery and pickup in Shravasti, Ikauna, Bhinga, Balrampur and Bahraich.`,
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
        description: `Buy ${category.name.toLowerCase()} from Shop Shravasti. Local delivery and pickup in Shravasti, Ikauna, Bhinga, Balrampur and Bahraich. ${category.blurb || ""}`,
        path: `/shop?category=${categoryId}`,
      };
    }
    return {
      title: "Shop Online in Shravasti - Grocery, Clothes, Pooja, Hotel & Real Estate",
      description: "Browse Shop Shravasti for groceries, snacks, clothing, pooja items, souvenirs, hotel booking and real estate in Shravasti, Ikauna, Bhinga, Balrampur and Bahraich.",
      path: "/shop",
    };
  }, [categoryId, category, query, area, activeSub]);

  useSeo(seo);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(params);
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
    if (query) {
      const needle = query.toLowerCase();
      list = list.filter((product) => {
        const cat = getCategory(product.category);
        const name = cat?.name || "";
        const subs = (cat?.subcategories || []).map((sub) => sub.name).join(" ");
        const hay = [
          product.name, product.unit, product.desc, product.colour,
          product.propertyType, product.bhk, product.area, product.furnishing,
          product.possession, product.postedBy, name, subs,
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

    switch (sort) {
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
  }, [products, categoryId, query, activeSub, sort, offersOnly, travellerOnly, propertyMode, txn, bhk, postedBy, getCategory]);

  const clearFilters = () => setParams(new URLSearchParams());
  const hasFilters = categoryId !== "all" || query || area || activeSub || offersOnly || travellerOnly || sort !== "popular" || txn !== "all" || bhk !== "all" || postedBy !== "all";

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
                {activeSub
                  ? activeSub.name
                  : area
                    ? `Shopping in ${area}`
                    : query
                      ? t("shop.resultsFor", { query })
                      : category
                        ? categoryName(category)
                        : t("shop.fullShelf")}
              </h1>
              <p>
                {activeSub
                  ? propertyMode
                    ? `${activeSub.name} in Shravasti, Ikauna, Bhinga, Balrampur and Bahraich. Verified listings with transparent pricing, site visits and registry support from Shop Shravasti.`
                    : `${activeSub.name} from the ${categoryName(category)} collection at Shop Shravasti. Available for local delivery and pickup in Shravasti, Ikauna, Bhinga, Balrampur and Bahraich.`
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

          {subcategories.length > 0 && (
            <div className="filter-block">
              <h2>{propertyMode ? "Property type" : "Sub categories"}</h2>
              <ul className="filter-list">
                <li>
                  <button
                    type="button"
                    className={!activeSub ? "is-active" : ""}
                    onClick={() => selectSubcategory(null)}
                  >
                    <span aria-hidden="true">✦</span> All {categoryName(category)}
                    <small>
                      {products.filter((p) => p.category === categoryId).length}
                    </small>
                  </button>
                </li>
                {subcategories.map((sub) => {
                  const count = products.filter((p) =>
                    productMatchesSubcategory(p, sub, getCategory),
                  ).length;
                  return (
                    <li key={sub.id}>
                      <button
                        type="button"
                        className={activeSub?.id === sub.id ? "is-active" : ""}
                        onClick={() => selectSubcategory(sub)}
                      >
                        <span aria-hidden="true">›</span> {sub.name}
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
